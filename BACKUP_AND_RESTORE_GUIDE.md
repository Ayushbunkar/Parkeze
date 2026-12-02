# ParkEazy Backup & Restore Guide

## 1. Automated Backups
- Configure managed PostgreSQL daily automated snapshots (minimum 30-day retention) plus Point-In-Time Recovery (PITR) WAL archiving.
- Store an independent encrypted off-region copy (`pg_dump` encrypted via KMS/age) in secondary object storage.

## 2. Manual Logical Backup
```bash
pg_dump "$DATABASE_URL" --format=custom --no-owner --no-acl -f parkeazy_$(date +%Y%m%d_%H%M%S).dump
```

## 3. Database Restoration Procedure
1. Provision a clean target PostgreSQL database (never overwrite production directly before verifying).
2. Restore the dump:
   ```bash
   pg_restore --dbname="$TARGET_DATABASE_URL" --no-owner --no-acl --clean --if-exists parkeazy_backup.dump
   ```
3. Run `npx prisma migrate status` to confirm schema alignment.
4. Smoke-test `/api/v1/health`, booking read queries, and ledger integrity totals before switching traffic.
5. Schedule quarterly restore drills in staging to verify RTO/RPO.
