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
$linaId = $r.Json.id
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

# ================= 6. Tasks =================
Write-Host "`n== 6. Tasks (team A: Omar is lead; team B: Admin is lead) ==" -ForegroundColor Cyan

$inv = [cultureinfo]::InvariantCulture
$deadline = (Get-Date).AddDays(7).ToString("yyyy-MM-dd'T'HH:mm:ss", $inv)

# ---- create ----
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Design login page"; description = "First draft"; assigneeId = $saraId; deadline = $deadline; priority = "HIGH" } $omarToken
Expect "Lead creates a task" $r 201
Report "Status defaults to TODO" ($r.Json.status -eq "TODO")
Report "Assignee is Sara" ($r.Json.assignee.email -eq $saraEmail.ToLower())
Report "Priority is HIGH" ($r.Json.priority -eq "HIGH")
Report "CreatedBy is the lead" ($r.Json.createdBy.email -eq $omarEmail.ToLower())
$task1 = $r.Json.id

$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Write README"; deadline = $deadline } $omarToken
Expect "Lead creates a task with only title and deadline" $r 201
Report "Priority defaults to MEDIUM" ($r.Json.priority -eq "MEDIUM")
Report "No assignee" ($null -eq $r.Json.assignee)
$task2 = $r.Json.id

$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Nope"; deadline = $deadline } $linaToken
Expect "A member cannot create a task" $r 403
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Nope"; deadline = $deadline } $saraToken
Expect "The old lead (now a member) cannot create a task" $r 403
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Nope"; deadline = $deadline } $adminToken
Expect "The Admin (not lead, not member) cannot create a task" $r 403
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Nope"; deadline = $deadline }
Expect "Create a task without a token" $r 401
$r = Call POST "/api/teams/999999/tasks" @{ title = "Nope"; deadline = $deadline } $omarToken
Expect "Create a task in an unknown team" $r 404

$r = Call POST "/api/teams/$teamAId/tasks" @{ deadline = $deadline } $omarToken
Expect "Create without a title" $r 400
Report "Validation error names the title field" ($null -ne $r.Json.fieldErrors.title)
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "No deadline" } $omarToken
Expect "Create without a deadline" $r 400
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Bad priority"; deadline = $deadline; priority = "URGENT" } $omarToken
Expect "Create with an invalid priority" $r 400
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Outsider assignee"; deadline = $deadline; assigneeId = $adminId } $omarToken
Expect "Assignee who is not a team member" $r 400
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Ghost assignee"; deadline = $deadline; assigneeId = 999999 } $omarToken
Expect "Assignee who does not exist" $r 400

# ---- list and view ----
$r = Call GET "/api/teams/$teamAId/tasks" $null $omarToken
Expect "Lead lists the tasks" $r 200
Report "Team A has exactly two tasks" (@($r.Json).Count -eq 2)
$r = Call GET "/api/teams/$teamAId/tasks" $null $linaToken
Expect "A member lists the tasks" $r 200
$r = Call GET "/api/teams/$teamAId/tasks" $null $saraToken
Expect "The assignee lists the tasks" $r 200
$r = Call GET "/api/teams/$teamAId/tasks" $null $adminToken
Expect "The Admin (not lead, not member) cannot list the tasks" $r 403
$r = Call GET "/api/teams/$teamAId/tasks"
Expect "List tasks without a token" $r 401
$r = Call GET "/api/teams/999999/tasks" $null $omarToken
Expect "List tasks of an unknown team" $r 404

$r = Call GET "/api/tasks/$task1" $null $linaToken
Expect "A member views one task" $r 200
$r = Call GET "/api/tasks/$task1" $null $adminToken
Expect "The Admin (not lead, not member) cannot view a task" $r 403
$r = Call GET "/api/tasks/999999" $null $omarToken
Expect "View an unknown task" $r 404

# ---- edit ----
$r = Call PUT "/api/tasks/$task1" @{ title = "Design login page v2"; description = "Final"; assigneeId = $linaId; deadline = $deadline; priority = "LOW" } $omarToken
Expect "Lead edits and reassigns a task" $r 200
Report "Title changed" ($r.Json.title -eq "Design login page v2")
Report "Assignee is now Lina" ($r.Json.assignee.email -eq $linaEmail.ToLower())
Report "Priority changed to LOW" ($r.Json.priority -eq "LOW")
Report "Status is untouched" ($r.Json.status -eq "TODO")

$r = Call PUT "/api/tasks/$task1" @{ title = "Design login page v2"; deadline = $deadline } $omarToken
Expect "Lead edits again without an assignee" $r 200
Report "Assignee is cleared" ($null -eq $r.Json.assignee)
Report "Priority is kept when not sent" ($r.Json.priority -eq "LOW")

$r = Call PUT "/api/tasks/$task1" @{ title = "Hacked"; deadline = $deadline } $saraToken
Expect "A member cannot edit a task" $r 403
$r = Call PUT "/api/tasks/$task1" @{ title = "Hacked"; deadline = $deadline } $adminToken
Expect "The Admin (not lead, not member) cannot edit a task" $r 403
$r = Call PUT "/api/tasks/$task1" @{ title = "Edit"; deadline = $deadline; assigneeId = $adminId } $omarToken
Expect "Edit with an assignee who is not a member" $r 400
$r = Call PUT "/api/tasks/$task1" @{ title = ""; deadline = $deadline } $omarToken
Expect "Edit with an empty title" $r 400
$r = Call PUT "/api/tasks/999999" @{ title = "Edit"; deadline = $deadline } $omarToken
Expect "Edit an unknown task" $r 404
$r = Call GET "/api/tasks/$task1" $null $linaToken
Report "Failed edits changed nothing" ($r.Json.title -eq "Design login page v2")

# ---- delete ----
$r = Call DELETE "/api/tasks/$task2" $null $linaToken
Expect "A member cannot delete a task" $r 403
$r = Call DELETE "/api/tasks/$task2" $null $adminToken
Expect "The Admin (not lead, not member) cannot delete a task" $r 403
$r = Call DELETE "/api/tasks/$task2" $null $omarToken
Expect "Lead deletes a task" $r 204
$r = Call GET "/api/tasks/$task2" $null $omarToken
Expect "The deleted task is gone" $r 404
$r = Call DELETE "/api/tasks/$task2" $null $omarToken
Expect "Delete the same task again" $r 404
$r = Call GET "/api/teams/$teamAId/tasks" $null $omarToken
Report "Team A is back to one task" (@($r.Json).Count -eq 1)

# ---- the Admin as lead of team B ----
$r = Call POST "/api/teams/$teamBId/tasks" @{ title = "Prepare demo"; deadline = $deadline; assigneeId = $linaId } $adminToken
Expect "Admin (as lead of team B) creates a task" $r 201
$taskB = $r.Json.id
$r = Call GET "/api/teams/$teamBId/tasks" $null $adminToken
Expect "Admin (as lead of team B) lists tasks" $r 200
$r = Call GET "/api/teams/$teamBId/tasks" $null $linaToken
Expect "Lina (member of team B) lists tasks" $r 200
$r = Call POST "/api/teams/$teamBId/tasks" @{ title = "Nope"; deadline = $deadline } $linaToken
Expect "Lina (member of team B) cannot create a task" $r 403
$r = Call GET "/api/teams/$teamBId/tasks" $null $saraToken
Expect "Sara (not in team B) cannot list its tasks" $r 403
$r = Call GET "/api/tasks/$taskB" $null $saraToken
Expect "Sara (not in team B) cannot view its task" $r 403
$r = Call PUT "/api/tasks/$taskB" @{ title = "Hacked"; deadline = $deadline } $omarToken
Expect "Omar (lead of team A) cannot edit a team B task" $r 403

# ================= 7. Moving tasks (drag-and-drop) =================
Write-Host "`n== 7. Moving tasks (team A: Omar is lead; team B: Admin is lead) ==" -ForegroundColor Cyan

$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Sara task"; deadline = $deadline; assigneeId = $saraId } $omarToken
$taskS = $r.Json.id
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Lina task"; deadline = $deadline; assigneeId = $linaId } $omarToken
$taskL = $r.Json.id
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Unassigned task"; deadline = $deadline } $omarToken
$taskN = $r.Json.id

# ---- allowed moves ----
$r = Call PATCH "/api/tasks/$taskS/status" @{ status = "IN_PROGRESS" } $omarToken
Expect "Lead moves Sara's task" $r 200
Report "Status is IN_PROGRESS" ($r.Json.status -eq "IN_PROGRESS")
$r = Call PATCH "/api/tasks/$taskS/status" @{ status = "IN_REVIEW" } $saraToken
Expect "Assignee moves her own task" $r 200
$r = Call PATCH "/api/tasks/$taskS/status" @{ status = "DONE" } $saraToken
Expect "Assignee moves her task to DONE" $r 200
$r = Call GET "/api/tasks/$taskS" $null $linaToken
Report "The new status persisted" ($r.Json.status -eq "DONE")
$r = Call PATCH "/api/tasks/$taskS/status" @{ status = "TODO" } $saraToken
Expect "Assignee moves her task back to TODO" $r 200
$r = Call PATCH "/api/tasks/$taskS/status" @{ status = "TODO" } $saraToken
Expect "Moving to the same status is accepted" $r 200
$r = Call PATCH "/api/tasks/$taskN/status" @{ status = "IN_PROGRESS" } $omarToken
Expect "Lead moves an unassigned task" $r 200

# ---- rejected moves ----
$r = Call PATCH "/api/tasks/$taskL/status" @{ status = "DONE" } $saraToken
Expect "A member cannot move someone else's task" $r 403
$r = Call PATCH "/api/tasks/$taskN/status" @{ status = "DONE" } $linaToken
Expect "A member cannot move an unassigned task" $r 403
$r = Call PATCH "/api/tasks/$taskS/status" @{ status = "DONE" } $zedToken
Expect "A member with no tasks cannot move Sara's task" $r 403
$r = Call PATCH "/api/tasks/$taskS/status" @{ status = "DONE" } $adminToken
Expect "The Admin (not lead, not member) cannot move a task" $r 403
$r = Call PATCH "/api/tasks/$taskS/status" @{ status = "DONE" }
Expect "Move without a token" $r 401
$r = Call PATCH "/api/tasks/999999/status" @{ status = "DONE" } $omarToken
Expect "Move an unknown task" $r 404
$r = Call PATCH "/api/tasks/$taskS/status" @{ status = "FINISHED" } $omarToken
Expect "Move to an invalid status" $r 400
$r = Call PATCH "/api/tasks/$taskS/status" @{} $omarToken
Expect "Move without a status" $r 400
$r = Call PATCH "/api/tasks/$taskS/status" "{bad json" $omarToken
Expect "Move with malformed JSON" $r 400
$r = Call GET "/api/tasks/$taskL" $null $omarToken
Report "Rejected moves changed nothing" ($r.Json.status -eq "TODO")

# ---- editing does not undo a move ----
$r = Call PATCH "/api/tasks/$taskL/status" @{ status = "IN_REVIEW" } $linaToken
Expect "Lina moves her task to IN_REVIEW" $r 200
$r = Call PUT "/api/tasks/$taskL" @{ title = "Lina task renamed"; deadline = $deadline; assigneeId = $linaId } $omarToken
Expect "Lead edits the moved task" $r 200
Report "Editing a task keeps its status" ($r.Json.status -eq "IN_REVIEW")

# ---- team B: the Admin is lead, Lina is the assignee ----
$r = Call PATCH "/api/tasks/$taskB/status" @{ status = "IN_PROGRESS" } $adminToken
Expect "Admin (as lead of team B) moves a task" $r 200
$r = Call PATCH "/api/tasks/$taskB/status" @{ status = "IN_REVIEW" } $linaToken
Expect "Lina (assignee in team B) moves her task" $r 200
$r = Call PATCH "/api/tasks/$taskB/status" @{ status = "DONE" } $omarToken
Expect "Omar (lead of team A) cannot move a team B task" $r 403
$r = Call PATCH "/api/tasks/$taskB/status" @{ status = "DONE" } $saraToken
Expect "Sara (not in team B) cannot move a team B task" $r 403

# ---- an Admin who is only a member of team A ----
$r = Call POST "/api/teams/$teamAId/members" @{ email = $AdminEmail } $adminToken
Expect "Admin adds himself as a plain member of team A" $r 201
$r = Call GET "/api/teams/$teamAId/tasks" $null $adminToken
Expect "Admin (member of team A) can now list the tasks" $r 200
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Nope"; deadline = $deadline } $adminToken
Expect "Admin (member, not lead) still cannot create tasks" $r 403
$r = Call POST "/api/teams/$teamAId/tasks" @{ title = "Admin task"; deadline = $deadline; assigneeId = $adminId } $omarToken
Expect "Lead assigns a task to the Admin" $r 201
$taskAdm = $r.Json.id
$r = Call PATCH "/api/tasks/$taskAdm/status" @{ status = "IN_PROGRESS" } $adminToken
Expect "Admin moves a task assigned to him" $r 200
$r = Call PATCH "/api/tasks/$taskN/status" @{ status = "DONE" } $adminToken
Expect "Admin (member) cannot move other people's tasks" $r 403
$r = Call DELETE "/api/tasks/$taskN" $null $adminToken
Expect "Admin (member) cannot delete tasks" $r 403

# ================= Summary =================
Write-Host ""
$total = $script:passed + $script:failed
if ($script:failed -eq 0) {
    Write-Host "ALL $total CHECKS PASSED" -ForegroundColor Green
} else {
    Write-Host "$($script:failed) of $total CHECKS FAILED" -ForegroundColor Red
    exit 1
}