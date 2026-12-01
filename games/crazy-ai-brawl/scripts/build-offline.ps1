param([switch]$RetroArt)

$ErrorActionPreference='Stop'
$folder=Split-Path -Parent $PSScriptRoot
$workspace=Split-Path -Parent (Split-Path -Parent $folder)
$encoding=[Text.UTF8Encoding]::new($false)
$content=[IO.File]::ReadAllText((Join-Path $folder 'index.html'))
$content=[regex]::Replace($content,'<link rel="stylesheet" href="([^"]+)">',{
  param($match)
  "<style>" + [Environment]::NewLine + [IO.File]::ReadAllText((Join-Path $folder $match.Groups[1].Value)) + "</style>"
})
$scripts=foreach($tag in [regex]::Matches($content,'<script defer src="([^"]+)"></script>')){
  $content=$content.Replace($tag.Value,'')
  if($RetroArt -and $tag.Groups[1].Value -eq 'src/render.js'){
    $retroFolder=Join-Path $folder 'assets/retro-flash'
    $images=foreach($name in 'deepseek-atlas.png','deck-background.png','deck-platforms.png'){
      $bytes=[IO.File]::ReadAllBytes((Join-Path $retroFolder $name))
      'data:image/png;base64,' + [Convert]::ToBase64String($bytes)
    }
    $sources=ConvertTo-Json -InputObject @($images) -Compress
    "<script>const RetroFlashSources = " + $sources + ";`n" + [IO.File]::ReadAllText((Join-Path $folder 'src/retro-art.js')) + "</script>"
  }
  "<script>" + [Environment]::NewLine + [IO.File]::ReadAllText((Join-Path $folder $tag.Groups[1].Value)) + [Environment]::NewLine + "</script>"
}
$notice=[IO.File]::ReadAllText((Join-Path $folder 'assets/NOTICE.txt'))
$license=[IO.File]::ReadAllText((Join-Path $folder 'assets/vendor/daisyui-LICENSE'))
$filename='crazy-ai-brawl.html'
if($RetroArt){
  $filename='crazy-ai-brawl-retro-2d.html'
  $content=$content.Replace('</title>',' | Retro Flash</title>')
}
$outputFolder=Join-Path $workspace 'dist/crazy-ai-brawl'
[IO.Directory]::CreateDirectory($outputFolder) | Out-Null
$target=Join-Path $outputFolder $filename
[IO.File]::WriteAllText($target,$content.Replace('</body>',("<!--" + $notice + $license + "-->" + ($scripts -join [Environment]::NewLine) + "</body>")),$encoding)
Get-Item -LiteralPath $target | Select-Object Name,Length,LastWriteTime
