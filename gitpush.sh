#!/system/bin/sh

cd /storage/emulated/0/project/project01 || exit 1

git add .
git commit -m "update"
git push
