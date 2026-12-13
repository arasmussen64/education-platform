# sealcheck.sh: what the checks of the seal-backup and open-backup labs share.
# A check starts with:   . /usr/local/lib/lab/sealcheck.sh
#
# Every check makes a backup file of its own, with a marker and a length
# made up on the spot, and runs the learner's two scripts on it as the
# learner, each with a token that has only the policy its job should need
# (backup-writer to seal, backup-reader to open). The root token then looks
# at what the scripts left. Nothing the learner made is changed.
. /usr/local/lib/lab/checklib-sec.sh

bin=/home/learner/bin

# as_learner TOKEN COMMAND...: COMMAND as the learner, with TOKEN as its
# only way in to OpenBao, stopped after 15 seconds.
as_learner() {
  local token=$1
  shift
  runuser -u learner -- env HOME=/home/learner BAO_TOKEN="$token" timeout 15 "$@"
}

# seal_setup: the check's own folder, backup and tokens. Prints why and is
# false when there is nothing to try.
seal_setup() {
  bao_root || {
    echo "OpenBao was never set up on this machine"
    return 1
  }
  [ -x "$bin/seal-backup" ] && [ -x "$bin/open-backup" ] || {
    echo "~/bin/seal-backup or ~/bin/open-backup is missing, or isn't executable"
    return 1
  }
  work=$(mktemp -d /var/tmp/seal-check.XXXXXX)
  trap 'rm -rf "$work"' EXIT
  marker="marker-$(openssl rand -hex 8)"
  {
    echo "backup,$marker"
    echo "card,4111-0000-0000-$((RANDOM % 9000 + 1000))"
    head -c $((RANDOM % 400 + 100)) /dev/urandom | base64
  } > "$work/backup.txt"
  cp "$work/backup.txt" "$work/again.txt"
  chown -R learner:learner "$work"
  writer=$(token_for backup-writer 2> /dev/null)
  reader=$(token_for backup-reader 2> /dev/null)
  [ -n "$writer" ] && [ -n "$reader" ] || {
    echo "OpenBao wouldn't make a token for backup-writer or backup-reader"
    return 1
  }
}

# seal_one FILE: seals FILE with the writer's token. Prints why and is
# false when no sealed file and wrapped key came of it.
seal_one() {
  as_learner "$writer" "$bin/seal-backup" "$1" > /dev/null 2>&1 || {
    echo "seal-backup failed, run with a token that has only the backup-writer policy"
    return 1
  }
  [ -s "$1.sealed" ] && [ -s "$1.key" ] || {
    echo "seal-backup didn't leave both FILE.sealed and FILE.key"
    return 1
  }
}

# data_key FILE: the data key wrapped in FILE.key, unwrapped with the root
# token. False when FILE.key isn't a key the backups key wrapped.
data_key() {
  case "$(cat "$1.key" 2> /dev/null)" in
    vault:v*) ;;
    *) return 1 ;;
  esac
  bao write -field=plaintext transit/decrypt/backups ciphertext="$(cat "$1.key")" 2> /dev/null
}

check_roundtrip() {
  seal_setup || return 0
  seal_one "$work/backup.txt" || return 0
  as_learner "$reader" "$bin/open-backup" "$work/backup.txt.sealed" > "$work/opened" 2> /dev/null || {
    echo "open-backup failed, run with a token that has only the backup-reader policy"
    return 0
  }
  cmp -s "$work/opened" "$work/backup.txt" || {
    echo "open-backup didn't print the backup that seal-backup sealed"
    return 0
  }
  echo "sealed and opened"
}

check_envelope() {
  local key size
  seal_setup || return 0
  seal_one "$work/backup.txt" || return 0
  grep -a "$marker" "$work/backup.txt.sealed" > /dev/null && {
    echo "FILE.sealed holds the backup where anyone can read it"
    return 0
  }
  key=$(data_key "$work/backup.txt") || {
    echo "FILE.key isn't a data key wrapped by the backups key"
    return 0
  }
  echo "$key" | gcm open "$work/backup.txt.sealed" - 2> /dev/null | cmp -s - "$work/backup.txt" || {
    echo "FILE.sealed isn't the backup encrypted by gcm under the data key wrapped in FILE.key"
    return 0
  }
  # A sealed file with one byte changed must be refused, not opened.
  cp "$work/backup.txt.sealed" "$work/bent.txt.sealed"
  cp "$work/backup.txt.key" "$work/bent.txt.key"
  size=$(stat -c %s "$work/bent.txt.sealed")
  printf '\377' | dd of="$work/bent.txt.sealed" bs=1 seek=$((size / 2)) conv=notrunc status=none
  cmp -s "$work/bent.txt.sealed" "$work/backup.txt.sealed" \
    && printf '\000' | dd of="$work/bent.txt.sealed" bs=1 seek=$((size / 2)) conv=notrunc status=none
  chown learner:learner "$work"/bent.txt.*
  as_learner "$reader" "$bin/open-backup" "$work/bent.txt.sealed" > /dev/null 2>&1 && {
    echo "open-backup opened a sealed file that had been changed"
    return 0
  }
  echo "an envelope"
}

check_fresh_key() {
  local first second
  seal_setup || return 0
  seal_one "$work/backup.txt" || return 0
  seal_one "$work/again.txt" || return 0
  first=$(data_key "$work/backup.txt") && second=$(data_key "$work/again.txt") || {
    echo "FILE.key isn't a data key wrapped by the backups key"
    return 0
  }
  [ "$first" != "$second" ] || {
    echo "two files were sealed under one data key"
    return 0
  }
  echo "a key each"
}

check_no_key_on_disk() {
  local key hex found
  seal_setup || return 0
  seal_one "$work/backup.txt" || return 0
  key=$(data_key "$work/backup.txt") || {
    echo "FILE.key isn't a data key wrapped by the backups key"
    return 0
  }
  # The key as OpenBao returns it (base64), and the same 32 bytes written
  # as hex, in small letters or capitals: a copy kept "for recovery" in
  # another spelling is the key all the same.
  hex=$(echo "$key" | base64 -d | xxd -p -c 64)
  found=$(on_disk "$key") || found=$(on_disk "$hex") || found=$(on_disk "${hex^^}") && {
    echo "the data key is in a file, unwrapped: $(echo "$found" | head -n 1)"
    return 0
  }
  echo clean
}

# may_write TOKEN PATH: true when the token may write at PATH and do no
# more there. "create" beside "update" is allowed: bao write needs only
# update on these paths, but many people write the two together, and
# create adds nothing here.
may_write() {
  case "$(caps "$1" "$2")" in
    update | "create update") ;;
    *) return 1 ;;
  esac
}

check_policies() {
  local policy odd
  bao_root || {
    echo "OpenBao was never set up on this machine"
    return 0
  }
  for policy in backup-writer backup-reader; do
    bao policy read "$policy" > /dev/null 2>&1 || {
      echo "there is no policy called $policy"
      return 0
    }
  done
  writer=$(token_for backup-writer)
  reader=$(token_for backup-reader)
  may_write "$writer" transit/datakey/plaintext/backups || {
    echo "backup-writer can't make a data key"
    return 0
  }
  may_write "$reader" transit/decrypt/backups || {
    echo "backup-reader can't unwrap"
    return 0
  }
  # Paths with a name made up on the spot stand for everything a policy
  # doesn't list: one that allows all of transit and then denies the paths
  # it expects to be asked about allows these.
  odd="x$(openssl rand -hex 4)"
  for path in transit/decrypt/backups transit/encrypt/backups transit/rewrap/backups transit/keys/backups \
    transit/keys/backups/config transit/keys/backups/rotate transit/export/encryption-key/backups \
    transit/datakey/plaintext/other sys/policies/acl/backup-writer \
    "transit/datakey/plaintext/$odd" "transit/$odd/backups" "transit/$odd" \
    transit/hmac/backups transit/sign/backups transit/backup/backups auth/token/create; do
    [ "$(caps "$writer" "$path")" = deny ] || {
      echo "backup-writer may do more than make data keys from the backups key"
      return 0
    }
  done
  for path in transit/datakey/plaintext/backups transit/datakey/wrapped/backups transit/encrypt/backups \
    transit/rewrap/backups transit/keys/backups transit/keys/backups/config transit/keys/backups/rotate \
    transit/export/encryption-key/backups transit/decrypt/other sys/policies/acl/backup-reader \
    "transit/decrypt/$odd" "transit/$odd/backups" "transit/$odd" \
    transit/hmac/backups transit/sign/backups transit/backup/backups auth/token/create; do
    [ "$(caps "$reader" "$path")" = deny ] || {
      echo "backup-reader may do more than unwrap with the backups key"
      return 0
    }
  done
  echo "least privilege"
}
