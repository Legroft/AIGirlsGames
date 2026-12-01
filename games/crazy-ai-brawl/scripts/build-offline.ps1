$ErrorActionPreference='Stop'
$folder=Split-Path -Parent $PSScriptRoot
$workspace=Split-Path -Parent (Split-Path -Parent $folder)
$encoding=[Text.UTF8Encoding]::new($false)
$content=[IO.File]::ReadAllText((Join-Path $folder 'index.html'))
$content=[regex]::Replace($content,'<link rel="stylesheet" href="([^"]+)">',{
  param($match)
  "<style>" + [Environment]::NewLine + [IO.File]::ReadAllText((Join-Path $folder $match.Groups[1].Value)) + "</style>"
})
$retroFolder=Join-Path $folder 'assets/retro-flash'
$images=[ordered]@{}
foreach($image in (Get-ChildItem -LiteralPath $retroFolder -File -Filter '*.png' | Sort-Object Name)){
  $bytes=[IO.File]::ReadAllBytes($image.FullName)
  $images[$image.Name]='data:image/png;base64,' + [Convert]::ToBase64String($bytes)
}
$sources=ConvertTo-Json -InputObject $images -Compress
$scripts=foreach($tag in [regex]::Matches($content,'<script defer src="([^"]+)"></script>')){
  $content=$content.Replace($tag.Value,'')
  "<script>" + [Environment]::NewLine + [IO.File]::ReadAllText((Join-Path $folder $tag.Groups[1].Value)) + [Environment]::NewLine + "</script>"
}
$notice=[IO.File]::ReadAllText((Join-Path $folder 'assets/NOTICE.txt'))
$license=[IO.File]::ReadAllText((Join-Path $folder 'assets/vendor/daisyui-LICENSE'))
$outputFolder=Join-Path $workspace 'dist/crazy-ai-brawl'
[IO.Directory]::CreateDirectory($outputFolder) | Out-Null
$target=Join-Path $outputFolder 'crazy-ai-brawl-retro-2d.html'
$assetScript="<script>const EmbeddedArtSources = " + $sources + ";</script>"
[IO.File]::WriteAllText($target,$content.Replace('</body>',("<!--" + $notice + $license + "-->" + $assetScript + ($scripts -join [Environment]::NewLine) + "</body>")),$encoding)
Get-Item -LiteralPath $target | Select-Object Name,Length,LastWriteTime
