#!/bin/bash
set -eu
cd "$(dirname "$0")"
icons=App/Assets.xcassets/AppIcon.appiconset
mkdir -p "$icons"
echo '{"info":{"author":"xcode","version":1}}' > App/Assets.xcassets/Contents.json
echo '{"images":[{"filename":"Falowen.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}' > "$icons/Contents.json"
sips -z 1024 1024 ../web/public/logo512.png --out "$icons/Falowen.png"
xcodegen generate
