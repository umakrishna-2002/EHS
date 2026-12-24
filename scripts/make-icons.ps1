Add-Type -AssemblyName System.Drawing

function New-Icon([int]$size, [string]$path) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::FromArgb(13, 148, 136))
  $g.ScaleTransform($size / 128.0, $size / 128.0)

  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 7
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

  $heart = New-Object System.Drawing.Drawing2D.GraphicsPath
  $heart.AddBezier(64, 102, 46, 90, 30, 75, 30, 55.5)
  $heart.AddBezier(30, 55.5, 30, 41.5, 40.5, 32, 52, 32)
  $heart.AddBezier(52, 32, 58.8, 32, 64, 35.8, 64, 40.5)
  $heart.AddBezier(64, 40.5, 64, 35.8, 69.2, 32, 76, 32)
  $heart.AddBezier(76, 32, 87.5, 32, 98, 41.5, 98, 55.5)
  $heart.AddBezier(98, 55.5, 98, 75, 82, 90, 64, 102)
  $g.DrawPath($pen, $heart)

  $pts = @(
    (New-Object System.Drawing.PointF 36, 64), (New-Object System.Drawing.PointF 52, 64),
    (New-Object System.Drawing.PointF 58, 50), (New-Object System.Drawing.PointF 67, 78),
    (New-Object System.Drawing.PointF 74, 60), (New-Object System.Drawing.PointF 80, 64),
    (New-Object System.Drawing.PointF 92, 64)
  )
  $pen2 = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 6
  $pen2.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen2.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen2.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $g.DrawLines($pen2, [System.Drawing.PointF[]]$pts)

  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

New-Icon 192 "assets/icon-192.png"
New-Icon 512 "assets/icon-512.png"
New-Icon 180 "assets/icon-180.png"
Get-ChildItem assets | Select-Object Name, Length
