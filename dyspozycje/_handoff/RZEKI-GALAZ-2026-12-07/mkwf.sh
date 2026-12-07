#!/bin/bash
# usage: mkwf.sh TAG "opis"
cd "$(dirname "$0")"
sed -e "s|__TAG__|$1|g" -e "s|__DESC__|$2|g" WEB-NEW.js > "WEB-$1.js"
echo "WEB-$1.js"
