/*
 * daemon-timestamps: makes a program stamp its packets with its own clock.
 *
 * chronyd asks the kernel to stamp each NTP packet as it arrives and leaves
 * (SO_TIMESTAMP, SO_TIMESTAMPNS, SO_TIMESTAMPING). The kernel stamps with the
 * real clock. On a lab machine whose clock is an offset (libfaketime), chronyd
 * would then mix two clocks in one measurement: tried 2026-12-12, a server
 * 0.25 s off measured as "-125ms +/- 125ms". Refusing the three options makes
 * chronyd fall back to reading the clock itself, as it does on a kernel
 * without them, so every timestamp is the machine's.
 *
 *   gcc -O2 -Wall -Werror -fPIC -shared -o daemon-timestamps.so daemon-timestamps.c
 */
#define _GNU_SOURCE
#include <dlfcn.h>
#include <errno.h>
#include <stddef.h>
#include <sys/socket.h>

#ifndef SO_TIMESTAMPING
#define SO_TIMESTAMPING 37
#endif

int setsockopt(int fd, int level, int name, const void *value, socklen_t len)
{
  static int (*real)(int, int, int, const void *, socklen_t);

  if (level == SOL_SOCKET && (name == SO_TIMESTAMP || name == SO_TIMESTAMPNS || name == SO_TIMESTAMPING))
  {
    errno = ENOPROTOOPT;
    return -1;
  }
  if (real == NULL)
    real = (int (*)(int, int, int, const void *, socklen_t)) dlsym(RTLD_NEXT, "setsockopt");
  return real(fd, level, name, value, len);
}
