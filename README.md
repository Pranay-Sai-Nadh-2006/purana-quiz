# Purana Quiz

A multilingual quiz about Indian epics and traditions. Play timed or practice rounds across 12 topics, review answers and challenge friends. Includes English, Telugu, Hindi, Tamil and Kannada question sets.

## Run locally

With Python 3.11 or later, run

```sh
cd web
python -m pip install -r requirements.txt
python server.py
```

Open http://localhost:3000. The first run creates a private database and admin key in `.purana-data/`. Keep both private. This server is intended for development and trusted testing.

- [Web, offline build, administration and tests](web/README.md)
- [Android and iOS projects](mobile/README.md)

The mobile project bundles a snapshot of the web client in `mobile/www`. Refresh it after editing the web frontend, then run `npm run sync` in the mobile directory.
