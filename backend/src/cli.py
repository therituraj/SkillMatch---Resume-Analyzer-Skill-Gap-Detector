"""Admin commands. Usage: python -m src.cli make-admin you@example.com"""
import sys

import src.models  # noqa: F401
from src.services.auth import UserCRUD
from src.utils.get_db import SessionLocal


def main() -> int:
    if len(sys.argv) != 3 or sys.argv[1] != "make-admin":
        print(__doc__)
        return 2
    with SessionLocal() as db:
        user = UserCRUD.get_user_by_email(db, sys.argv[2])
        if user is None:
            print(f"No account for {sys.argv[2]}. Sign up in the app first, then run this again.")
            return 1
        user.is_superuser = True
        db.commit()
        print(f"{user.email} is now an admin. Reload the app to see the admin panel.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
