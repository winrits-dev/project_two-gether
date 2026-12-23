#!/bin/sh
# Runs a command with Java 25+ available. Uses the system Java if there is one, otherwise the portable JRE
# in ~/.local/share/two-gether/jre25 (the Firestore emulator needs Java 25+).
if ! java -version >/dev/null 2>&1; then
  JAVA_HOME="$HOME/.local/share/two-gether/jre25/Contents/Home"
  [ -x "$JAVA_HOME/bin/java" ] || { echo "No Java found. Install Java 25+ (see README)." >&2; exit 1; }
  export JAVA_HOME PATH="$JAVA_HOME/bin:$PATH"
fi
exec "$@"
