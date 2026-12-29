#!/bin/sh
# MongoDB de un solo uso. Con réplica, porque los pedidos se guardan en una transacción.
set -e
docker run -d --name base -p 27017:27017 mongo:8.0 --replSet rs --bind_ip_all >/dev/null
hasta() { timeout 60 sh -c "until docker exec base mongosh --quiet --eval '$1' 2>/dev/null | grep -q $2; do sleep 1; done"; }
hasta 'db.adminCommand({ ping: 1 }).ok' 1
docker exec base mongosh --quiet --eval 'rs.initiate({ _id: "rs", members: [{ _id: 0, host: "127.0.0.1:27017" }] }).ok'
hasta 'db.hello().isWritablePrimary' true
