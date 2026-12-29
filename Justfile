set windows-shell := ["powershell.exe", "-NoProfile", "-Command"]

# list recipes
default:
    @just --list

# serve docs at http://localhost:8000
docs:
    python -m http.server 8000 --directory docs

# serve the static site (same files as docs)
run:
    python -m http.server 8000 --directory docs
