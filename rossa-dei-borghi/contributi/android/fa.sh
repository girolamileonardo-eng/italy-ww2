set -e; cd /home/claude/apk
A=p/assets/gioco; rm -rf p/assets p/out; mkdir -p $A/lib/font p/out/c
S=/home/claude/g/site; D=/home/claude/italy-ww2/rossa-dei-borghi
(cd $D; tar cf - --exclude=contributi --exclude=app --exclude=avvio.html --exclude=verifica.html --exclude=cuoci.html .) | tar xf - -C $A
C=""
for w in 400 500 600; do cp font/fontsource-barlow-6*/package/files/barlow-latin-$w-normal.woff2 $A/lib/font/b$w.woff2; C="$C@font-face{font-family:Barlow;font-weight:$w;src:url(lib/font/b$w.woff2)}"; done
for w in 500 600 700 800; do cp font/fontsource-barlow-condensed-6*/package/files/barlow-condensed-latin-$w-normal.woff2 $A/lib/font/c$w.woff2; C="$C@font-face{font-family:'Barlow Condensed';font-weight:$w;src:url(lib/font/c$w.woff2)}"; done
C="$C" python3 - <<'P'
import re,os
f='p/assets/gioco/index.html';s=open(f).read();s,n=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>','<style>'+os.environ['C']+'</style>',s);assert n==1;open(f,'w').write(s)
P
J=/usr/lib/android-sdk/platforms/android-23/android.jar
aapt package -f -M p/AndroidManifest.xml -S p/res -A p/assets -I $J -0 arsc -0 webp -0 woff2 -0 png -F p/out/a.apk
javac -nowarn -source 8 -target 8 -bootclasspath $J -sourcepath p/stub -encoding UTF-8 -d p/out/c p/src/it/girolami/regno/*.java 2>&1 | grep -v "warning\|JAVA_TOOL" || true
(cd p/out/c; rm -rf android; dalvik-exchange --dex --min-sdk-version=24 --output=../classes.dex . )
(cd p/out; zip -q a.apk classes.dex)
zipalign -f 4 p/out/a.apk p/out/b.apk
[ -f chiave.jks ] || keytool -genkeypair -keystore chiave.jks -storepass regno3comuni -alias regno -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=Leonardo Girolami" 2>/dev/null
apksigner sign --ks chiave.jks --ks-pass pass:regno3comuni --min-sdk-version 24 --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out Regno-dei-3-Comuni.apk p/out/b.apk
apksigner verify -v Regno-dei-3-Comuni.apk 2>&1 | grep "^Ver"; ls -la Regno-dei-3-Comuni.apk; unzip -l p/out/a.apk | tail -1; aapt dump badging Regno-dei-3-Comuni.apk 2>/dev/null | head -8
