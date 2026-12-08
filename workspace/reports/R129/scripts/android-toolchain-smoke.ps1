# R129 Android 工具链端到端冒烟：kotlinc -> d8 -> aapt2 -> apksigner -> zipalign -> adb install
$ErrorActionPreference = 'Stop'
$sdk = 'C:\Users\Oreki\AppData\Local\Android\Sdk'
$bt = "$sdk\build-tools\37.0.0"
$root = 'C:\Users\Oreki\AD-Oreki-Edition\reports\R129\evidence\tool-smoke'
New-Item -ItemType Directory -Force -Path $root, "$root\src", "$root\res\values", "$root\classes", "$root\dex" | Out-Null

# 1. 最小 Kotlin 源码 + 最小 Activity-free Manifest（仅用于验证工具链，不是游戏产物）
@'
package oreki.smoke

object Smoke {
    @JvmStatic
    fun main(args: Array<String>) {
        println("oreki-toolchain-smoke ok")
    }
}
'@ | Set-Content -LiteralPath "$root\src\Smoke.kt" -Encoding utf8

@'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="oreki.smoke">
    <application android:label="OrekiSmoke" />
</manifest>
'@ | Set-Content -LiteralPath "$root\AndroidManifest.xml" -Encoding utf8

@'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">OrekiSmoke</string>
</resources>
'@ | Set-Content -LiteralPath "$root\res\values\strings.xml" -Encoding utf8

$kotlinc = 'C:\Users\Oreki\Tools\kotlinc\bin\kotlinc.bat'
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-27.0.1.0.3'

Write-Output '[1/8] kotlinc 编译 class'
& $kotlinc -nowarn -d "$root\classes" "$root\src\Smoke.kt" 2>&1 | Out-String | Write-Output
Get-ChildItem "$root\classes" -Recurse -Filter '*.class' | Select-Object Name

Write-Output '[2/8] d8 生成 dex'
& cmd /c "`"$bt\d8.bat`" --min-api 32 --output `"$root\dex`" `"$root\classes\oreki\smoke\Smoke.class`"" 2>&1 | Out-String | Write-Output
Get-ChildItem "$root\dex" | Select-Object Name,Length

Write-Output '[3/8] aapt2 compile/link'
& "$bt\aapt2.exe" compile --dir "$root\res" -o "$root\res-compiled.zip" 2>&1 | Out-String | Write-Output
& "$bt\aapt2.exe" link -o "$root\smoke-unsigned.apk" -I "$sdk\platforms\android-37.0\android.jar" --manifest "$root\AndroidManifest.xml" -R "$root\res-compiled.zip" --auto-add-overlay 2>&1 | Out-String | Write-Output
Write-Output ('apk exists: ' + (Test-Path "$root\smoke-unsigned.apk"))

Write-Output '[4/8] 注入 classes.dex 到 APK'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open("$root\smoke-unsigned.apk",'Update')
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, "$root\dex\classes.dex", 'classes.dex') | Out-Null
$zip.Dispose()

Write-Output '[5/8] 生成调试密钥并签名'
if (-not (Test-Path "$root\smoke.jks")) {
  & "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -keystore "$root\smoke.jks" -storepass smokepass -keypass smokepass -alias smoke -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Oreki Smoke, OU=R129, O=Oreki, L=Hangzhou, ST=Zhejiang, C=CN" 2>&1 | Out-String | Write-Output
}
& cmd /c "`"$bt\apksigner.bat`" sign --ks `"$root\smoke.jks`" --ks-pass pass:smokepass --key-pass pass:smokepass --ks-key-alias smoke --out `"$root\smoke-signed.apk`" `"$root\smoke-unsigned.apk`"" 2>&1 | Out-String | Write-Output

Write-Output '[6/8] zipalign 校验'
& "$bt\zipalign.exe" -c -v 4 "$root\smoke-signed.apk" 2>&1 | Select-Object -Last 3 | Out-String | Write-Output

Write-Output '[7/8] apksigner verify'
& cmd /c "`"$bt\apksigner.bat`" verify --print-certs `"$root\smoke-signed.apk`"" 2>&1 | Select-String -Pattern 'Verified|Signer|SHA-256' | Select-Object -First 4 | Out-String | Write-Output

Write-Output '[8/8] 安装到 AVD 并启动验证'
$adb = "$sdk\platform-tools\adb.exe"
& $adb -s emulator-5554 install -r "$root\smoke-signed.apk" 2>&1 | Out-String | Write-Output
& $adb -s emulator-5554 shell pm list packages oreki.smoke 2>&1 | Out-String | Write-Output
& $adb -s emulator-5554 shell app_process /system/bin oreki.smoke.Smoke 2>&1 | Out-String | Write-Output

Write-Output '[done] 冒烟产物位于 reports/R129/evidence/tool-smoke'
