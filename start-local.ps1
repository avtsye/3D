$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $PSScriptRoot).Path
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 8765)
function Send-Response($stream, [int]$status, [string]$reason, [string]$type, [byte[]]$body, [bool]$headOnly) {
    $header = "HTTP/1.1 $status $reason`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`nConnection: close`r`nCache-Control: no-store`r`nX-Content-Type-Options: nosniff`r`n`r`n"
    $headerBytes = [Text.Encoding]::ASCII.GetBytes($header)
    $stream.Write($headerBytes, 0, $headerBytes.Length)
    if (-not $headOnly -and $body.Length -gt 0) { $stream.Write($body, 0, $body.Length) }
}
try {
    $listener.Start()
    Write-Host "Architectural Atlas is running at http://127.0.0.1:8765/"
    Write-Host "Local-only server. No internet or additional installation is needed. Press Ctrl+C to stop."
    Start-Process 'http://127.0.0.1:8765/'
    while ($true) {
        $client = $listener.AcceptTcpClient()
        $reader = $null
        $stream = $null
        try {
            $stream = $client.GetStream()
            $reader = [IO.StreamReader]::new($stream, [Text.Encoding]::ASCII, $false, 1024, $true)
            $requestLine = $reader.ReadLine()
            if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }
            $parts = $requestLine.Split(' ')
            $method = $parts[0]
            $headOnly = $method -eq 'HEAD'
            while ($true) { $line = $reader.ReadLine(); if ([string]::IsNullOrEmpty($line)) { break } }
            if ($method -ne 'GET' -and -not $headOnly) {
                Send-Response $stream 405 'Method Not Allowed' 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('Method not allowed')) $false
                continue
            }
            $url = [Uri]::new('http://127.0.0.1:8765' + $parts[1])
            $relative = [Uri]::UnescapeDataString($url.AbsolutePath.TrimStart('/'))
            if ([string]::IsNullOrWhiteSpace($relative)) { $relative = 'index.html' }
            $fullPath = [IO.Path]::GetFullPath((Join-Path $root $relative))
            if (-not $fullPath.StartsWith($root + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
                Send-Response $stream 403 'Forbidden' 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('Forbidden')) $headOnly
                continue
            }
            if (-not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
                Send-Response $stream 404 'Not Found' 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('Not found')) $headOnly
                continue
            }
            $extension = [IO.Path]::GetExtension($fullPath).ToLowerInvariant()
            $contentType = switch ($extension) {
                '.html' { 'text/html; charset=utf-8' }
                '.js' { 'text/javascript; charset=utf-8' }
                '.css' { 'text/css; charset=utf-8' }
                '.json' { 'application/json; charset=utf-8' }
                '.svg' { 'image/svg+xml' }
                '.png' { 'image/png' }
                '.jpg' { 'image/jpeg' }
                '.webp' { 'image/webp' }
                '.glb' { 'model/gltf-binary' }
                default { 'application/octet-stream' }
            }
            $bytes = [IO.File]::ReadAllBytes($fullPath)
            Send-Response $stream 200 'OK' $contentType $bytes $headOnly
        } catch {
            Write-Warning $_
        } finally {
            if ($reader) { $reader.Dispose() }
            if ($stream) { $stream.Dispose() }
            $client.Close()
        }
    }
} finally {
    $listener.Stop()
}