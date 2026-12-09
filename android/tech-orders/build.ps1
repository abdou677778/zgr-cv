param(
 [string]$Sdk='C:/Users/ADMIN ADV/AppData/Local/Android/Sdk',
 [string]$Jdk='C:/Program Files/Android/Android Studio/jbr'
)
$ErrorActionPreference='Stop'
$taskSources=$PSScriptRoot
$taskRoot=[System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../output/android-tech-orders'))
if(!(Test-Path -LiteralPath (Join-Path $taskRoot '.local-signing/debug.keystore'))){throw 'Clé de signature existante absente. Aucune nouvelle clé ne sera créée.'}
if(!(Test-Path -LiteralPath (Join-Path $taskRoot 'res'))){throw 'Ressources Android locales absentes.'}
$taskBuild=Join-Path $taskRoot 'build'
$taskTools=Join-Path $Sdk 'build-tools/36.0.0'
$taskAndroidJar=Join-Path $Sdk 'platforms/android-35/android.jar'
$taskJava=Join-Path $Jdk 'bin/java.exe'
$taskKey=Join-Path $taskRoot '.local-signing/debug.keystore'
foreach($taskDir in @($taskBuild,(Join-Path $taskBuild 'classes'),(Join-Path $taskBuild 'dex'),(Join-Path $taskBuild 'gen'),(Join-Path $taskRoot '.local-signing'))){New-Item -ItemType Directory -Force -Path $taskDir | Out-Null}
function Invoke-Checked([string]$Program,[string[]]$Arguments){ & $Program @Arguments; if($LASTEXITCODE -ne 0){throw "Build command failed: $Program"} }
Invoke-Checked (Join-Path $taskTools 'aapt2.exe') @('compile','--dir',(Join-Path $taskRoot 'res'),'-o',(Join-Path $taskBuild 'compiled.zip'))
Invoke-Checked (Join-Path $taskTools 'aapt2.exe') @('link','-I',$taskAndroidJar,'--manifest',(Join-Path $taskSources 'AndroidManifest.xml'),'--java',(Join-Path $taskBuild 'gen'),'--min-sdk-version','26','--target-sdk-version','35','-o',(Join-Path $taskBuild 'unsigned.apk'),(Join-Path $taskBuild 'compiled.zip'))
Invoke-Checked (Join-Path $Jdk 'bin/javac.exe') @('-encoding','UTF-8','-source','8','-target','8','-classpath',$taskAndroidJar,'-d',(Join-Path $taskBuild 'classes'),(Join-Path $taskSources 'MainActivity.java'),(Join-Path $taskSources 'ConnectionPolicy.java'))
$taskClasses=@(Get-ChildItem -LiteralPath (Join-Path $taskBuild 'classes') -Recurse -Filter '*.class' | ForEach-Object {$_.FullName})
Invoke-Checked $taskJava (@('-cp',(Join-Path $taskTools 'lib/d8.jar'),'com.android.tools.r8.D8','--lib',$taskAndroidJar,'--min-api','26','--output',(Join-Path $taskBuild 'dex'))+$taskClasses)
Invoke-Checked (Join-Path $Jdk 'bin/jar.exe') @('uf',(Join-Path $taskBuild 'unsigned.apk'),'-C',(Join-Path $taskBuild 'dex'),'classes.dex')
Invoke-Checked (Join-Path $taskTools 'zipalign.exe') @('-f','-p','4',(Join-Path $taskBuild 'unsigned.apk'),(Join-Path $taskBuild 'aligned.apk'))
$taskApk=Join-Path $taskRoot 'ZGR-Tech-Orders-1.0.4-test.apk'
Invoke-Checked $taskJava @('-jar',(Join-Path $taskTools 'lib/apksigner.jar'),'sign','--ks',$taskKey,'--ks-key-alias','androiddebugkey','--ks-pass','pass:android','--key-pass','pass:android','--out',$taskApk,(Join-Path $taskBuild 'aligned.apk'))
Invoke-Checked $taskJava @('-jar',(Join-Path $taskTools 'lib/apksigner.jar'),'verify','--verbose',$taskApk)
Invoke-Checked (Join-Path $taskTools 'aapt2.exe') @('dump','badging',$taskApk)
Get-FileHash -LiteralPath $taskApk -Algorithm SHA256
