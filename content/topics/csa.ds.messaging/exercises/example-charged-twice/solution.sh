netlab show
on mq nats stream info ORDERS
on mq nats consumer info ORDERS charge
on mq nats pub --jetstream orders.new '{"order":"A100","amount":25}' -H Nats-Msg-Id:A100
sleep 3; journalctl -u 'shop-worker@*' -o cat --no-pager | grep A100
ledger
on mq nats pub --jetstream orders.new '{"order":"A101","amount":40}' -H Nats-Msg-Id:A101 && sleep 1.5 && sudo systemctl kill -s KILL "shop-worker@$(journalctl -u 'shop-worker@*' -o cat | grep -o '^pay[0-9]: charge A101' | tail -n 1 | cut -d: -f1)"
sleep 9; journalctl -u 'shop-worker@*' -o cat --no-pager | grep A101
ledger A101
sudo sed -i 's/^IDEMPOTENCY_KEY=.*/IDEMPOTENCY_KEY=order/' /etc/shop/worker.conf
sudo systemctl restart shop-worker@pay1 shop-worker@pay2 shop-worker@pay3
on mq nats pub --jetstream orders.new '{"order":"A102","amount":40}' -H Nats-Msg-Id:A102 && sleep 1.5 && sudo systemctl kill -s KILL "shop-worker@$(journalctl -u 'shop-worker@*' -o cat | grep -o '^pay[0-9]: charge A102' | tail -n 1 | cut -d: -f1)"
sleep 9; journalctl -u 'shop-worker@*' -o cat --no-pager | grep A102
ledger A102
on mq nats pub --jetstream orders.new '{"order":"A103","amount":15}' -H Nats-Msg-Id:A103
on mq nats pub --jetstream orders.new '{"order":"A103","amount":15}' -H Nats-Msg-Id:A103
sleep 11; on mq nats pub --jetstream orders.new '{"order":"A103","amount":15}' -H Nats-Msg-Id:A103
sleep 3; journalctl -u 'shop-worker@*' -o cat --no-pager | grep 'A103 15'; ledger A103
on mq nats pub --jetstream orders.new --count 9 '{"order":"S{{Count}}","amount":1}'
sleep 8; ledger | grep ' S'
