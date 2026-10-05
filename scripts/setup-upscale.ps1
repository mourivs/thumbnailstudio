$ErrorActionPreference = 'Stop'
$studioRoot = Split-Path -Parent $PSScriptRoot
$upscaleRoot = Join-Path $studioRoot '.tools/upscale'
$archive = Join-Path $upscaleRoot 'realesrgan-20220424.zip'
$runtime = Join-Path $upscaleRoot 'runtime'
New-Item -ItemType Directory -Force -Path $upscaleRoot | Out-Null
if (-not (Test-Path -LiteralPath $archive)) {
    Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-windows.zip' -OutFile $archive
}
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $archive).Hash -ne 'ABC02804E17982A3BE33675E4D471E91EA374E65B70167ABC09E31ACB412802D') {
    throw 'Arquivo diferente da versão validada. Instalação interrompida; revise o arquivo antes de tentar novamente.'
}
if (-not (Test-Path -LiteralPath $runtime)) { Expand-Archive -LiteralPath $archive -DestinationPath $runtime }
$exe = Join-Path $runtime 'realesrgan-ncnn-vulkan.exe'
$weights = Join-Path $runtime 'models/realesrgan-x4plus.bin'
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $exe).Hash -ne '07E49F7CBB4EDE01AE4DD4C399D3A7E5846E3D2085C3128EFF881E55CB7B1A0C') { throw 'Executável diferente da versão validada.' }
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $weights).Hash -ne '713EE713B0353AFAA27976F0563A64A5043BD70B9BD8936C2E26E25EBCDBCDDF') { throw 'Pesos diferentes da versão validada.' }
Copy-Item -LiteralPath (Join-Path $studioRoot 'third-party/Real-ESRGAN-LICENSE.txt') -Destination (Join-Path $runtime 'LICENSE.txt')
Write-Output 'Modelo local preparado. Reinicie a API para detectá-lo. Não houve chamada paga.'
