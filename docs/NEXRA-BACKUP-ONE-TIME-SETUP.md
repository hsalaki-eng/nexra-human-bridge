# NEXRA PostgreSQL backup — one-time setup

The scheduled encrypted backup workflow is installed on the repository's default branch.
It runs every Sunday at 02:15 UTC and can also be started manually from GitHub Actions.

## 1. Create an age keypair on a trusted computer

Install age from its official release/package manager, then run:

```sh
age-keygen -o nexra-backup-identity.txt
```

The command prints a public recipient beginning with `age1...`. Copy only that public recipient.
Keep `nexra-backup-identity.txt` offline in two separately protected locations. Never upload,
commit, email, or paste the private identity into ChatGPT, GitHub, or Railway.

## 2. Configure the repository

Open the repository on GitHub:
Settings → Secrets and variables → Actions.

Create:
- Repository secret `NEXRA_DATABASE_URL`: the Railway PostgreSQL connection URL. Use the Railway dashboard's copy control; do not paste it into chat or a GitHub issue.
- Repository variable `NEXRA_BACKUP_AGE_RECIPIENT`: the public `age1...` recipient from step 1. This is not secret.

Because the repository is public, backup release assets are publicly downloadable ciphertext.
Only someone holding the offline private age identity can decrypt them. Do not use this workflow
if public ciphertext availability is unacceptable; move the repository to private or use a private
object-storage destination before the first run.

## 3. Run and verify

Open Actions → NEXRA encrypted PostgreSQL backup → Run workflow.
A successful run creates a prerelease containing a `.dump.age` file and a SHA-256 file.
The job validates the PostgreSQL custom archive before encryption. This is not a restore test.

## 4. Restore test (required before calling the backup proven)

On a trusted computer with age and PostgreSQL client tools installed:

```sh
sha256sum -c nexra-postgres-<timestamp>.dump.age.sha256
age --decrypt --identity nexra-backup-identity.txt --output restore-test.dump nexra-postgres-<timestamp>.dump.age
pg_restore --list restore-test.dump
```

For a true recovery drill, restore into a separate, disposable PostgreSQL database and verify
expected schemas/table counts. Never restore over production during a test.

## Security and operational notes

- The private age identity is the recovery key; losing it makes encrypted backups unrecoverable.
- Rotate the Railway database credential if it has ever been exposed. Never put it in repository files.
- GitHub Actions scheduled workflows run from the default branch. This workflow is installed on `main`.
- The schedule does not prove a backup exists: verify the Actions run and release asset after setup.
- Railway PITR remains unavailable on the current non-Pro workspace. This workflow is an independent backup path, not PITR.
