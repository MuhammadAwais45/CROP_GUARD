$ErrorActionPreference = "Stop"

Write-Host "Creating native React Native CLI project..." -ForegroundColor Cyan
$projectName = "PlantDocAI"
$tempParent = Join-Path $env:TEMP "PlantDocAI_RNBootstrap"
$tempProject = Join-Path $tempParent $projectName

if (Test-Path $tempParent) { Remove-Item $tempParent -Recurse -Force }
New-Item -ItemType Directory -Path $tempParent | Out-Null

Push-Location $tempParent
try {
  npx @react-native-community/cli@20.0.0 init $projectName --version 0.81.5 --skip-install
  if ($LASTEXITCODE -ne 0) { throw "React Native CLI project generation failed." }
} finally {
  Pop-Location
}

$sourceRoot = $PSScriptRoot
$nativeAndroid = Join-Path $tempProject "android"
$nativeIos = Join-Path $tempProject "ios"

if (!(Test-Path $nativeAndroid)) { throw "Generated Android folder was not found." }

# Preserve app source and package configuration; bring in the generated native projects.
if (Test-Path (Join-Path $sourceRoot "android")) {
  Remove-Item (Join-Path $sourceRoot "android") -Recurse -Force
}
Copy-Item $nativeAndroid (Join-Path $sourceRoot "android") -Recurse

if (Test-Path $nativeIos) {
  if (Test-Path (Join-Path $sourceRoot "ios")) { Remove-Item (Join-Path $sourceRoot "ios") -Recurse -Force }
  Copy-Item $nativeIos (Join-Path $sourceRoot "ios") -Recurse
}

# Add camera permission to the generated Android manifest.
$manifest = Join-Path $sourceRoot "android\app\src\main\AndroidManifest.xml"
$xml = Get-Content $manifest -Raw
if ($xml -notmatch 'android.permission.CAMERA') {
  $permission = '    <uses-permission android:name="android.permission.CAMERA" />' + [Environment]::NewLine
  $replacement = $permission + '    <application'
  $xml = $xml.Replace('<application', $replacement)
  [System.IO.File]::WriteAllText($manifest, $xml, (New-Object System.Text.UTF8Encoding($false)))
}

Write-Host "Native folders generated. Next run: npm install" -ForegroundColor Green
Write-Host "Then run npm start and npm run android in separate terminals."
