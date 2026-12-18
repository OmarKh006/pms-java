param(
    [string]$BaseUrl = "http://localhost:9090",
    [string]$AdminEmail = "",
    [string]$AdminPassword = ""
)

# ---------- read admin login from .env if not given ----------
function Get-EnvValue($Key) {
    if (Test-Path ".env") {
        $line = Get-Content ".env" | Where-Object { $_ -match "^$Key=" } | Select-Object -First 1
        if ($line) { return $line.Substring($Key.Length + 1).Trim() }
    }
    return $null
}
if (-not $AdminEmail)    { $AdminEmail    = Get-EnvValue "ADMIN_EMAIL" }
if (-not $AdminEmail)    { $AdminEmail    = "admin@pms.com" }
if (-not $AdminPassword) { $AdminPassword = Get-EnvValue "ADMIN_PASSWORD" }
if (-not $AdminPassword) {
    Write-Host "Admin password not found. Run: .\smoke-test.ps1 -AdminPassword 'yourpassword'" -ForegroundColor Red
    exit 1
}

$script:passed = 0
$script:failed = 0

function Report([string]$Name, [bool]$Ok) {
    if ($Ok) { $script:passed++; Write-Host "  PASS  $Name" -ForegroundColor Green }
    else     { $script:failed++; Write-Host "  FAIL  $Name" -ForegroundColor Red }
}

function Call {
    param([string]$Method, [string]$Path, $Body = $null, [string]$Token = "")
    $req = @{ Method = $Method; Uri = "$BaseUrl$Path"; UseBasicParsing = $true }
    if ($Token) { $req["Headers"] = @{ Authorization = "Bearer $Token" } }
    if ($null -ne $Body) {
        $req["ContentType"] = "application/json"
        if ($Body -is [string]) { $req["Body"] = $Body } else { $req["Body"] = ($Body | ConvertTo-Json -Depth 5) }
    }
    $status = 0
    $content = ""
    try {
        $resp = Invoke-WebRequest @req
        $status = [int]$resp.StatusCode
        $content = $resp.Content
        } catch {
        if ($_.Exception.Response) {
            $status = [int]$_.Exception.Response.StatusCode
            $content = $_.ErrorDetails.Message
            if (-not $content) {
                try {
                    $stream = $_.Exception.Response.GetResponseStream()
                    $reader = New-Object System.IO.StreamReader($stream)
                    $content = $reader.ReadToEnd()
                } catch { }
            }
        } else {
            Write-Host "Cannot reach $BaseUrl : $($_.Exception.Message)" -ForegroundColor Red
            exit 1
        }
    }
    $json = $null
    if ($content) { try { $json = $content | ConvertFrom-Json } catch { } }
    return [pscustomobject]@{ Status = $status; Json = $json }
}

function Expect([string]$Name, $Response, [int]$Status) {
    Report "$Name (expected $Status, got $($Response.Status))" ($Response.Status -eq $Status)
}

function Get-Names($Response) { return @($Response.Json | ForEach-Object { $_.name }) }

$run = Get-Random -Minimum 1000 -Maximum 9999
$pw = "Passw0rd123"
$saraEmail = "sara$run@test.com"
$omarEmail = "omar$run@test.com"
$linaEmail = "lina$run@test.com"
$zedEmail  = "zed$run@test.com"
$teamA = "Alpha$run"
$teamB = "Beta$run"

Write-Host "Testing $BaseUrl (run id $run)" -ForegroundColor Cyan

# ================= 1. Signup and login =================
Write-Host "`n== 1. Signup and login ==" -ForegroundColor Cyan

$r = Call POST "/api/auth/signup" @{ name = "Sara"; email = $saraEmail; password = $pw; role = "ADMIN" }
Expect "Signup Sara" $r 201
Report "Role is forced to USER even if the client sends ADMIN" ($r.Json.role -eq "USER")
Report "Response has no password fields" (-not ($r.Json.PSObject.Properties.Name -contains "password") -and -not ($r.Json.PSObject.Properties.Name -contains "passwordHash"))
$saraId = $r.Json.id

$r = Call POST "/api/auth/signup" @{ name = "Omar"; email = $omarEmail; password = $pw };  Expect "Signup Omar" $r 201
$omarId = $r.Json.id
$r = Call POST "/api/auth/signup" @{ name = "Lina"; email = $linaEmail; password = $pw };  Expect "Signup Lina" $r 201
$r = Call POST "/api/auth/signup" @{ name = "Zed";  email = $zedEmail;  password = $pw };  Expect "Signup Zed (stays outside every team)" $r 201

$r = Call POST "/api/auth/signup" @{ name = "Sara"; email = $saraEmail; password = $pw }
Expect "Duplicate email" $r 409
$r = Call POST "/api/auth/signup" @{ name = "Sara"; email = $saraEmail.ToUpper(); password = $pw }
Expect "Duplicate email in capital letters" $r 409
$r = Call POST "/api/auth/signup" @{ name = "X"; email = "short$run@test.com"; password = "123" }
Expect "Short password" $r 400
Report "Validation error names the password field" ($null -ne $r.Json.fieldErrors.password)
$r = Call POST "/api/auth/signup" @{ name = "X"; email = "abc"; password = $pw }
Expect "Invalid email format" $r 400

$r = Call POST "/api/auth/login" @{ email = $saraEmail; password = $pw }
Expect "Login Sara" $r 200
Report "Token type is Bearer and a token is returned" ($r.Json.tokenType -eq "Bearer" -and $r.Json.accessToken.Length -gt 20)
$saraToken = $r.Json.accessToken
$r = Call POST "/api/auth/login" @{ email = $saraEmail.ToUpper(); password = $pw }
Expect "Login with capital letters in the email" $r 200
$r = Call POST "/api/auth/login" @{ email = $saraEmail; password = "wrongpassword" }
Expect "Wrong password" $r 401
$r = Call POST "/api/auth/login" @{ email = "nobody$run@test.com"; password = $pw }
Expect "Unknown email" $r 401

$r = Call POST "/api/auth/login" @{ email = $omarEmail; password = $pw };  $omarToken = $r.Json.accessToken
$r = Call POST "/api/auth/login" @{ email = $linaEmail; password = $pw };  $linaToken = $r.Json.accessToken
$r = Call POST "/api/auth/login" @{ email = $zedEmail;  password = $pw };  $zedToken  = $r.Json.accessToken
$r = Call POST "/api/auth/login" @{ email = $AdminEmail; password = $AdminPassword }
Expect "Login seeded Admin" $r 200
Report "Admin has the ADMIN role" ($r.Json.user.role -eq "ADMIN")
$adminToken = $r.Json.accessToken

# ================= 2. Token protection =================
Write-Host "`n== 2. Token protection ==" -ForegroundColor Cyan

$r = Call GET "/api/users/me"
Expect "/me without a token" $r 401
$r = Call GET "/api/users/me" $null $saraToken
Expect "/me with a token" $r 200
Report "/me returns the right user" ($r.Json.email -eq $saraEmail.ToLower())

$parts = $saraToken.Split(".")
$sig = $parts[2]
$swap = if ($sig[0] -eq "A") { "B" } else { "A" }
$badToken = $parts[0] + "." + $parts[1] + "." + $swap + $sig.Substring(1)
$r = Call GET "/api/users/me" $null $badToken
Expect "/me with a tampered token" $r 401
$r = Call GET "/api/teams/mine"
Expect "/api/teams/mine without a token" $r 401
$r = Call GET "/api/users/me" $null $adminToken
$adminId = $r.Json.id

# ================= 3. Teams =================
Write-Host "`n== 3. Teams ==" -ForegroundColor Cyan

$r = Call POST "/api/teams" @{ name = $teamA } $adminToken
Expect "Admin creates team A" $r 201
Report "New team has no lead" ($null -eq $r.Json.lead)
$teamAId = $r.Json.id

$r = Call POST "/api/teams" @{ name = "Nope$run" } $saraToken
Expect "Normal user cannot create a team" $r 403
$r = Call POST "/api/teams" @{ name = "Nope$run" }
Expect "Create team without a token" $r 401
$r = Call POST "/api/teams" @{ name = $teamA } $adminToken
Expect "Duplicate team name" $r 409
$r = Call POST "/api/teams" @{ name = "" } $adminToken
Expect "Empty team name" $r 400

$r = Call GET "/api/teams" $null $adminToken
Expect "Admin lists all teams" $r 200
Report "List contains team A" ((Get-Names $r) -contains $teamA)
$r = Call GET "/api/teams" $null $saraToken
Expect "Normal user cannot list all teams" $r 403

$r = Call PUT "/api/teams/$teamAId/lead" @{ userId = $saraId } $saraToken
Expect "Normal user cannot assign a lead" $r 403
$r = Call PUT "/api/teams/$teamAId/lead" @{ userId = $saraId } $adminToken
Expect "Admin assigns Sara as lead" $r 200
Report "Lead in the response is Sara" ($r.Json.lead.email -eq $saraEmail.ToLower())
$r = Call PUT "/api/teams/$teamAId/lead" @{ userId = 999999 } $adminToken
Expect "Assign lead: unknown user" $r 404
$r = Call PUT "/api/teams/999999/lead" @{ userId = $saraId } $adminToken
Expect "Assign lead: unknown team" $r 404
$r = Call PUT "/api/teams/$teamAId/lead" @{} $adminToken
Expect "Assign lead: missing userId" $r 400

$r = Call GET "/api/teams/mine" $null $saraToken
Report "Sara (lead) sees team A in /mine" ((Get-Names $r) -contains $teamA)
$r = Call GET "/api/teams/mine" $null $omarToken
Report "Omar (not in any team) does not see team A" (-not ((Get-Names $r) -contains $teamA))

$r = Call GET "/api/teams/$teamAId" $null $zedToken
Expect "Outsider cannot open team A" $r 403
$r = Call GET "/api/teams/$teamAId" $null $saraToken
Expect "Lead opens team A" $r 200
$r = Call GET "/api/teams/$teamAId" $null $adminToken
Expect "Admin opens team A" $r 200
$r = Call GET "/api/teams/999999" $null $adminToken
Expect "Unknown team" $r 404

# ================= 4. Members =================
Write-Host "`n== 4. Members (team A, Sara is lead) ==" -ForegroundColor Cyan

$r = Call POST "/api/teams/$teamAId/members" @{ email = $omarEmail } $saraToken
Expect "Lead adds Omar" $r 201
Report "New member is not the lead" ($r.Json.lead -eq $false)
Report "joinedAt is filled in" ($null -ne $r.Json.joinedAt)
$r = Call POST "/api/teams/$teamAId/members" @{ email = $omarEmail } $saraToken
Expect "Add the same member twice" $r 409
$r = Call POST "/api/teams/$teamAId/members" @{ email = "nobody$run@test.com" } $saraToken
Expect "Add an unknown email" $r 404
$r = Call POST "/api/teams/$teamAId/members" @{ email = $linaEmail } $omarToken
Expect "A plain member cannot add members" $r 403
$r = Call POST "/api/teams/$teamAId/members" @{ email = $linaEmail } $zedToken
Expect "An outsider cannot add members" $r 403
$r = Call POST "/api/teams/$teamAId/members" @{ email = $linaEmail } $adminToken
Expect "Admin (not the lead) adds Lina" $r 201
$r = Call POST "/api/teams/$teamAId/members" @{ email = "abc" } $saraToken
Expect "Add member with an invalid email" $r 400
Report "Validation error names the email field" ($null -ne $r.Json.fieldErrors.email)
$r = Call POST "/api/teams/$teamAId/members" @{} $saraToken
Expect "Add member without an email" $r 400
$r = Call POST "/api/teams/$teamAId/members" "{bad json" $saraToken
Expect "Add member with malformed JSON" $r 400
$r = Call POST "/api/teams/$teamAId/members" @{ email = $saraEmail.ToUpper() } $saraToken
Expect "Add the lead again, in capital letters" $r 409
$r = Call POST "/api/teams/999999/members" @{ email = $omarEmail } $saraToken
Expect "Add member to an unknown team" $r 404

$r = Call GET "/api/teams/$teamAId/members" $null $saraToken
Expect "Lead lists members" $r 200
Report "Three members: Sara, Omar, Lina" (@($r.Json).Count -eq 3)
$saraRow = @($r.Json) | Where-Object { $_.email -eq $saraEmail.ToLower() }
$omarRow = @($r.Json) | Where-Object { $_.email -eq $omarEmail.ToLower() }
Report "Sara is flagged as lead, Omar is not" ($saraRow.lead -eq $true -and $omarRow.lead -eq $false)
$r = Call GET "/api/teams/$teamAId/members" $null $adminToken
Expect "Admin lists members" $r 200
$r = Call GET "/api/teams/$teamAId/members" $null $omarToken
Expect "A plain member cannot list members" $r 403
$r = Call GET "/api/teams/$teamAId/members" $null $zedToken
Expect "An outsider cannot list members" $r 403
$r = Call GET "/api/teams/999999/members" $null $saraToken
Expect "List members of an unknown team" $r 404

$r = Call GET "/api/teams/mine" $null $omarToken
Report "Omar (member) sees team A in /mine" ((Get-Names $r) -contains $teamA)
$r = Call GET "/api/teams/mine" $null $linaToken
Report "Lina (member) sees team A in /mine" ((Get-Names $r) -contains $teamA)
$r = Call GET "/api/teams/mine" $null $adminToken
Report "Admin is not a member of team A, so /mine hides it" (-not ((Get-Names $r) -contains $teamA))

# ================= 5. Lead changes and Admin as lead =================
Write-Host "`n== 5. Lead changes and Admin as lead ==" -ForegroundColor Cyan

$r = Call PUT "/api/teams/$teamAId/lead" @{ userId = $omarId } $adminToken
Expect "Admin reassigns the lead to Omar" $r 200
$r = Call GET "/api/teams/mine" $null $saraToken
Report "Old lead Sara stays on team A as a member" ((Get-Names $r) -contains $teamA)
$r = Call GET "/api/teams/$teamAId/members" $null $omarToken
Expect "New lead Omar can list members at once" $r 200
$r = Call GET "/api/teams/$teamAId/members" $null $saraToken
Expect "Old lead Sara can no longer list members" $r 403
$r = Call POST "/api/teams/$teamAId/members" @{ email = $zedEmail } $saraToken
Expect "Old lead Sara can no longer add members" $r 403
$r = Call POST "/api/teams/$teamAId/members" @{ email = $zedEmail } $omarToken
Expect "New lead Omar adds Zed" $r 201
$r = Call GET "/api/teams/mine" $null $zedToken
Report "Zed now sees team A" ((Get-Names $r) -contains $teamA)

$r = Call POST "/api/teams" @{ name = $teamB } $adminToken
Expect "Admin creates team B" $r 201
$teamBId = $r.Json.id
$r = Call PUT "/api/teams/$teamBId/lead" @{ userId = $adminId } $adminToken
Expect "Admin assigns himself as lead of team B" $r 200
$r = Call GET "/api/teams/mine" $null $adminToken
Report "Admin sees team B in /mine" ((Get-Names $r) -contains $teamB)
$r = Call POST "/api/teams/$teamBId/members" @{ email = $linaEmail } $adminToken
Expect "Admin (as lead) adds Lina to team B" $r 201
$r = Call GET "/api/teams/$teamBId/members" $null $adminToken
Report "Team B has two members: the Admin (lead) and Lina" (@($r.Json).Count -eq 2)
$adminRow = @($r.Json) | Where-Object { $_.email -eq $AdminEmail.ToLower() }
Report "The Admin is flagged as lead in team B" ($adminRow.lead -eq $true)
$r = Call GET "/api/teams/$teamBId" $null $saraToken
Expect "Sara (not in team B) cannot open team B" $r 403

# ================= Summary =================
Write-Host ""
$total = $script:passed + $script:failed
if ($script:failed -eq 0) {
    Write-Host "ALL $total CHECKS PASSED" -ForegroundColor Green
} else {
    Write-Host "$($script:failed) of $total CHECKS FAILED" -ForegroundColor Red
    exit 1
}