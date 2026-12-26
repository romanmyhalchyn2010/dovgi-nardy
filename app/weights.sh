#!/bin/sh
# usage: weights.sh net.bin  -> assets/weights.js
printf "Engine.load(Uint8Array.from(atob('%s'),function(c){return c.charCodeAt(0)}).buffer);\n" "$(base64 -w0 "$1")" > "$(dirname "$0")/assets/weights.js"
