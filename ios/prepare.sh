#!/bin/bash
set -eu
cd "$(dirname "$0")"
icons=App/Assets.xcassets/AppIcon.appiconset
mkdir -p "$icons"
echo '{"info":{"author":"xcode","version":1}}' > App/Assets.xcassets/Contents.json
echo '{"images":[{"filename":"Falowen.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}' > "$icons/Contents.json"
swift Icon.swift
mkdir -p App/Assets.xcassets/LaunchMark.imageset
cp "$icons/Falowen.png" App/Assets.xcassets/LaunchMark.imageset/mark.png
echo '{"images":[{"filename":"mark.png","idiom":"universal","scale":"1x"}],"info":{"author":"xcode","version":1}}' > App/Assets.xcassets/LaunchMark.imageset/Contents.json
xcodegen generate
