#!/bin/sh
# Spielt Supabase-Nachbildung, Migration und Test in eine frische Datenbank.
# Erwartet einen erreichbaren PostgreSQL-Server (PGHOST/PGPORT/PGUSER wie üblich).
set -e
cd "$(dirname "$0")/.."
psql -q -c 'drop database if exists teilbar_test' -c 'create database teilbar_test'
psql -q -d teilbar_test -v ON_ERROR_STOP=1 -f tests/supabase_stub.sql -f migrations/0001_teilbar.sql -f tests/rls_test.sql
