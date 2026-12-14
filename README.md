# Controle Portátil

The GitHub Pages site serves the static interface from the repository root.
GitHub Pages does not run the Node server in `server/` or the Python controller
in `python/`; those files are included as source code only and need a separate
server and computer to run.

The browser script still uses a placeholder Render URL. Configure it for the
actual WebSocket server before expecting the controls to connect. The server
uses `PC_TOKEN` and `CONTROL_TOKEN`; keep their values out of this repository.
