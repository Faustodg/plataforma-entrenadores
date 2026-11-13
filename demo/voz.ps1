# Genera un archivo de voz (WAV) por escena, a partir de escenas.json, con las
# voces en español que trae Windows. Uso:  powershell -File voz.ps1 [-Voz Laura]
param([string]$Voz = "Laura")

$ErrorActionPreference = "Stop"
$carpeta = Split-Path -Parent $MyInvocation.MyCommand.Path
$salida = Join-Path $carpeta "salida\voz"
New-Item -ItemType Directory -Force $salida | Out-Null
$escenas = Get-Content -Raw -Encoding UTF8 (Join-Path $carpeta "escenas.json") | ConvertFrom-Json

# Las voces más nuevas de Windows ("OneCore") solo se usan con la API WinRT.
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null

# Espera el resultado de una operación asíncrona de WinRT.
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() |
  Where-Object { $_.Name -eq "AsTask" -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } |
  Select-Object -First 1
function Esperar($operacion, [Type]$tipo) {
  $tarea = $asTask.MakeGenericMethod($tipo).Invoke($null, @($operacion))
  $tarea.Wait() | Out-Null
  $tarea.Result
}

$sintetizador = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$elegida = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices |
  Where-Object { $_.Language -like "es-*" -and $_.DisplayName -match $Voz } | Select-Object -First 1
if (-not $elegida) { throw "No hay una voz en español que coincida con '$Voz'." }
$sintetizador.Voice = $elegida
"Voz: $($elegida.DisplayName) [$($elegida.Language)]"

foreach ($escena in $escenas) {
  $flujo = Esperar ($sintetizador.SynthesizeTextToStreamAsync($escena.voz)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $lector = New-Object Windows.Storage.Streams.DataReader($flujo.GetInputStreamAt(0))
  Esperar ($lector.LoadAsync([uint32]$flujo.Size)) ([uint32]) | Out-Null
  $bytes = New-Object byte[] ([int]$flujo.Size)
  $lector.ReadBytes($bytes)
  $archivo = Join-Path $salida "$($escena.id).wav"
  [IO.File]::WriteAllBytes($archivo, $bytes)
  "{0}  {1:N0} KB" -f $escena.id, ($bytes.Length / 1KB)
}
