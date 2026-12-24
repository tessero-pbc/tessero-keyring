#!/usr/bin/env bash
# pay-lab — the agent payments e2e lab: a member's VTA, a community (VTA + VTC with
# community payment cards on the simulated rail), a mediator and a DID host, each bound
# to 127.0.0.1 and reached through a public https tunnel: ngrok by default (one agent, the
# lab's own reserved domains), or cloudflared quick tunnels as the fallback (no account, a
# new hostname per `up`). The app refuses localhost, ports and private names.
#
#   pay-lab.sh up                 stop anything left, then bring the services up, mint every DID
#   pay-lab.sh down               stop what `up` started (by pid file, never by name)
#   pay-lab.sh status             what is running, the tunnels, stack.env
#   pay-lab.sh <admin command>    forwarded to lab-admin.mjs (community, member, payments):
#                                 setup-community | admit <personaDid> | new-payment | continue | state | …
#
# Binaries come from $LAB (build.sh / build2.sh in the lab folder): VTI `payments` with
# vta-service/payments,webvh and vtc-service/payments, the mediator v0.68.0 and the DID host.
# Nothing here is a secret worth keeping: every key is re-minted on each `up`, and the stack
# folder is mode 700 outside any repository.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
LAB="${LAB:-$HOME/agent-pay-lab}"
STACK="${STACK:-$LAB/stack}"
VTA_BIN="${VTA_BIN:-$LAB/bin/vta}"
VTC_BIN="${VTC_BIN:-$LAB/bin/vtc}"
PNM_BIN="${PNM_BIN:-$LAB/bin/pnm}"
MEDIATOR_BIN="${MEDIATOR_BIN:-$LAB/bin/mediator}"
MEDIATOR_SETUP_BIN="${MEDIATOR_SETUP_BIN:-$LAB/bin/mediator-setup}"
WEBVH_BIN="${WEBVH_BIN:-$LAB/bin/did-hosting-daemon}"

# Ports on 127.0.0.1, away from the shared stack's 8110-8112/8200/8534/7037/6379.
REDIS_PORT=6391; MED_PORT=7337; DIDS_PORT=8334; MEMBER_PORT=8310; COMMUNITY_PORT=8311; VTC_PORT=8320
# What the simulated seller sells (lab-only VTA patch, VTA_LAB_SIM_PRICES): target|minor units|currency|description.
export VTA_LAB_SIM_PRICES="${VTA_LAB_SIM_PRICES:-https://sportshop.example/kit/ball-5|2850|USD|Size 5 match ball;https://sportshop.example/kit/bibs|4600|USD|Training bibs (over the cap)}"

export RUST_MIN_STACK="${RUST_MIN_STACK:-33554432}"
export VTA_ALLOW_PRIVATE_ENDPOINTS=1                 # the mediator's own did:peer names 127.0.0.1-bound services
export VTA_HARDENED_ALLOW_INSECURE_SEED_BACKEND=1    # plaintext seed: a lab re-minted on every up
export VTI_SECURE_STORE=file                         # pnm/cnm never open the login Keychain

log() { printf '\n\033[1m==> %s\033[0m\n' "$*"; }
die() { echo "pay-lab: $*" >&2; exit 1; }

pid_of_port() { lsof -nP -iTCP:"$1" -sTCP:LISTEN -t 2>/dev/null | head -1 || true; }

stop_port() { # port: SIGTERM, wait for the store to close; never SIGKILL a store
  local port=$1 pid
  pid=$(pid_of_port "$port"); [ -n "$pid" ] || return 0
  kill "$pid" 2>/dev/null || true
  for _ in $(seq 1 40); do kill -0 "$pid" 2>/dev/null || return 0; sleep 0.5; done
  die ":$port (pid $pid) did not stop after SIGTERM; not re-provisioning over it"
}

start_bg() { # name cmd... -> runs detached, pid in $STACK/pids/<name>.pid
  local name=$1; shift
  nohup "$@" > "$STACK/logs/$name.log" 2>&1 &
  echo $! > "$STACK/pids/$name.pid"
}

wait_port() { # port seconds
  for _ in $(seq 1 $(( $2 * 2 ))); do [ -n "$(pid_of_port "$1")" ] && return 0; sleep 0.5; done
  die "nothing listening on :$1 after $2 s"
}

wait_http() { # url seconds
  for _ in $(seq 1 "$2"); do curl -fsS -m 4 -o /dev/null "$1" 2>/dev/null && return 0; sleep 1; done
  die "$1 did not answer in $2 s"
}

down() {
  log "stopping"
  for port in $VTC_PORT $MEMBER_PORT $COMMUNITY_PORT $DIDS_PORT $MED_PORT; do stop_port "$port"; done
  for f in "$STACK"/pids/*.pid; do
    [ -f "$f" ] || continue
    kill "$(cat "$f")" 2>/dev/null && echo "  stopped $(basename "$f" .pid)" || true
    rm -f "$f"
  done
  stop_port "$REDIS_PORT"
}

TUN="${TUN:-$LAB/tunnels}"
tunnel() { # name port -> echoes the https host. A live tunnel from an earlier attempt is kept and reused (its
  # hostname is what the DIDs get minted on); trycloudflare rate-limits new quick tunnels per address (429, 1015),
  # so a new one is asked for with backoff, for up to TUNNEL_WAIT_SECS (default 40 min).
  local name=$1 port=$2 host="" try=0 deadline=$(( $(date +%s) + ${TUNNEL_WAIT_SECS:-2400} ))
  mkdir -p "$TUN"
  if [ -f "$TUN/$name.pid" ] && kill -0 "$(cat "$TUN/$name.pid")" 2>/dev/null; then
    host=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$TUN/$name.log" 2>/dev/null | head -1 || true)
    grep -q "port=$port\b" "$TUN/$name.port" 2>/dev/null || host=""
    [ -n "$host" ] && { echo "  tunnel $name kept: $host" >&2; echo "${host#https://}"; return 0; }
    kill "$(cat "$TUN/$name.pid")" 2>/dev/null || true
  fi
  while [ "$(date +%s)" -lt "$deadline" ]; do
    try=$((try + 1))
    nohup cloudflared tunnel --no-autoupdate --url "http://127.0.0.1:$port" > "$TUN/$name.log" 2>&1 &
    echo $! > "$TUN/$name.pid"; echo "port=$port" > "$TUN/$name.port"
    for _ in $(seq 1 40); do
      host=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$TUN/$name.log" 2>/dev/null | head -1 || true)
      [ -n "$host" ] && { sleep 2; echo "  tunnel $name: $host (try $try)" >&2; echo "${host#https://}"; return 0; }
      kill -0 "$(cat "$TUN/$name.pid")" 2>/dev/null || break
      sleep 1
    done
    kill "$(cat "$TUN/$name.pid")" 2>/dev/null || true
    echo "  tunnel $name: none yet (try $try: $(grep -o 'status_code="[^"]*"' "$TUN/$name.log" | head -1)); waiting ${TUNNEL_RETRY_SECS:-300} s" >&2
    sleep "${TUNNEL_RETRY_SECS:-300}"
  done
  die "tunnel $name never came up (see $TUN/$name.log)"
}

# ngrok (the default): this machine's ngrok agent and account file, with this lab's tunnels file stacked on it
# ($LAB/ngrok-lab.yml, mode 600, tunnels only, no token, not committed): one agent process, the five named tunnels.
# Never --all. Domains this lab must never start (another stack's) are refused by the pattern in $NGROK_REFUSE, or
# in $LAB/ngrok-refuse when that is unset. Cloudflare quick tunnels are the fallback (TUNNEL_PROVIDER=cloudflare);
# one provider per run.
NGROK_ACCOUNT="${NGROK_ACCOUNT:-$HOME/.config/ngrok/ngrok.yml}"; NGROK_LAB="${NGROK_LAB:-$LAB/ngrok-lab.yml}"; NGROK_API=http://127.0.0.1:4046/api/tunnels
NGROK_REFUSE="${NGROK_REFUSE:-$(cat "$LAB/ngrok-refuse" 2>/dev/null || true)}"
ngrok_host() { curl -s -m 5 "$NGROK_API" | python3 -c "import sys,json; print(next((t['public_url'][8:] for t in json.load(sys.stdin)['tunnels'] if t['name']=='$1' and t['public_url'].startswith('https://')), ''))" 2>/dev/null; }
ngrok_up() {
  mkdir -p "$TUN"
  [ -n "$NGROK_REFUSE" ] || die "no refused-domain pattern: set NGROK_REFUSE or write it to $LAB/ngrok-refuse"
  grep -qE "$NGROK_REFUSE" "$NGROK_LAB" && die "$NGROK_LAB names a domain this lab must not start"
  if ! { [ -f "$TUN/ngrok.pid" ] && kill -0 "$(cat "$TUN/ngrok.pid")" 2>/dev/null; }; then
    nohup ngrok start --config "$NGROK_ACCOUNT" --config "$NGROK_LAB" --log "$TUN/ngrok.log" --log-format json \
      mediator dids member community vtc > /dev/null 2>&1 &
    echo $! > "$TUN/ngrok.pid"
  fi
  for _ in $(seq 1 30); do [ -n "$(ngrok_host vtc)" ] && break; sleep 1; done
  for n in mediator dids member community vtc; do [ -n "$(ngrok_host $n)" ] || die "ngrok has no $n tunnel (see $TUN/ngrok.log)"; done
}
down_tunnels() { for f in "$TUN"/*.pid; do [ -f "$f" ] && kill "$(cat "$f")" 2>/dev/null && echo "  stopped tunnel $(basename "$f" .pid)"; rm -f "$f"; done; }

wait_named() { # host...: until each fresh quick tunnel's name exists. Asked over HTTPS, not through this machine's
  # resolver: that one remembers "no such name" for a minute (the zone's negative TTL), and a VTA that looked itself up
  # too early was then not on its mediator when the lab first needed it.
  local h; for h in "$@"; do
    for _ in $(seq 1 90); do
      curl -s -m 6 -H 'accept: application/dns-json' "https://1.1.1.1/dns-query?name=$h&type=A" 2>/dev/null | grep -q '"Answer"' && continue 2
      sleep 2
    done
    die "$h never got an address"
  done
}

wait_public() { # host: a fresh quick tunnel's name takes a little while to resolve and route
  for _ in $(seq 1 60); do
    code=$(curl -s -m 6 -o /dev/null -w '%{http_code}' "https://$1/" 2>/dev/null || true)
    case "$code" in 000|530|1033|"") sleep 2 ;; *) return 0 ;; esac
  done
  die "https://$1 never routed"
}

pnm_profile() { # name port -> sets up $STACK/pnm-<name>: phase 1 (prints the admin did:key)
  export PNM_HOME="$STACK/pnm-$1"
  rm -rf "$PNM_HOME"; mkdir -p "$PNM_HOME"
  "$PNM_BIN" setup --name "$1" --overwrite 2>&1 | grep -o 'did:key:z[A-Za-z0-9]*' | head -1
}

setup_vta() { # name port host admin_did [extra toml]
  local name=$1 port=$2 host=$3 admin=$4 extra=${5:-}
  mkdir -p "$STACK/$name"
  cat > "$STACK/$name/setup.toml" <<EOF
config_path      = "$STACK/$name/config.toml"
data_dir         = "$STACK/$name/data"
public_url       = "https://$host"
vta_name         = "$name"
data_dir_exists  = "delete"
overwrite_config = true
admin_did        = "$admin"
admin_label      = "pay-lab $name admin"

[server]
host = "127.0.0.1"
port = $port

[secrets]
backend = "plaintext"

[messaging]
kind = "existing"
did  = "$MED_DID"

[vta_did]
kind = "create_webvh"
url  = "https://$host"
EOF
  "$VTA_BIN" setup --from "$STACK/$name/setup.toml" > "$STACK/logs/$name-setup.log" 2>&1 \
    || { tail -30 "$STACK/logs/$name-setup.log" >&2; die "vta setup $name failed"; }
  grep -o 'did:webvh:[A-Za-z0-9.%:_-]*' "$STACK/logs/$name-setup.log" | head -1
  # Enforce the VTA's policies (setup writes enforcement = false).
  sed -i.bak '/^\[policy\]/,/^\[/ s/^enforcement = false/enforcement = true/' "$STACK/$name/config.toml"; rm -f "$STACK/$name/config.toml.bak"
  if [ "$extra" = simulated ]; then
    # setup writes its own [payments] table (simulated = false): turn the simulated rail on there.
    sed -i.bak '/^\[payments\]/,/^\[/ s/^simulated = false/simulated = true/' "$STACK/$name/config.toml"; rm -f "$STACK/$name/config.toml.bak"
    grep -A1 '^\[payments\]' "$STACK/$name/config.toml" | grep -q 'simulated = true' || die "could not turn the simulated rail on for $name"
  fi
}

up() {
  for b in "$VTA_BIN" "$VTC_BIN" "$PNM_BIN" "$MEDIATOR_BIN" "$MEDIATOR_SETUP_BIN" "$WEBVH_BIN"; do
    [ -x "$b" ] || die "missing binary $b (run the lab builds first)"
  done
  command -v cloudflared >/dev/null || die "cloudflared is not installed"
  down
  rm -rf "$STACK"; mkdir -p "$STACK"/{logs,pids,mediator/conf,dids,redis}; chmod 700 "$STACK"

  log "redis :$REDIS_PORT (own instance, no persistence)"
  start_bg redis redis-server --port "$REDIS_PORT" --bind 127.0.0.1 --save "" --appendonly no --dir "$STACK/redis"
  wait_port "$REDIS_PORT" 10

  log "tunnels (${TUNNEL_PROVIDER:-ngrok})"
  if [ "${TUNNEL_PROVIDER:-ngrok}" = ngrok ]; then
    ngrok_up
    MED_HOST=$(ngrok_host mediator); DIDS_HOST=$(ngrok_host dids); MEMBER_HOST=$(ngrok_host member)
    COMMUNITY_HOST=$(ngrok_host community); VTC_HOST=$(ngrok_host vtc)
  else
    MED_HOST=$(tunnel mediator $MED_PORT); DIDS_HOST=$(tunnel dids $DIDS_PORT)
    MEMBER_HOST=$(tunnel member $MEMBER_PORT); COMMUNITY_HOST=$(tunnel community $COMMUNITY_PORT)
    VTC_HOST=$(tunnel vtc $VTC_PORT)
    wait_named "$MED_HOST" "$DIDS_HOST" "$MEMBER_HOST" "$COMMUNITY_HOST" "$VTC_HOST"
  fi
  echo "  mediator=$MED_HOST dids=$DIDS_HOST member=$MEMBER_HOST community=$COMMUNITY_HOST vtc=$VTC_HOST"

  log "mediator :$MED_PORT"
  # mediator-setup writes its file secret store as ./conf/secrets.json: run it in the stack folder, never in the repo.
  (cd "$STACK/mediator" && "$MEDIATOR_SETUP_BIN" --non-interactive --deployment local --protocol tsp \
    --did-method peer --public-url "https://$MED_HOST" --mediator-url "https://$MED_HOST" \
    --secret-storage file --ssl none --database-url "redis://127.0.0.1:$REDIS_PORT/0" \
    --admin generate --listen-address "127.0.0.1:$MED_PORT" \
    --config "$STACK/mediator/conf/mediator.toml" > "$STACK/logs/mediator-setup.log" 2>&1) \
    || { tail -30 "$STACK/logs/mediator-setup.log" >&2; die "mediator-setup failed"; }
  MED_DID=$(grep '^mediator_did' "$STACK/mediator/conf/mediator.toml" | sed 's/.*did:\/\///; s/"$//')
  [ -n "$MED_DID" ] || die "no mediator_did in mediator.toml"
  # A phone's WebSocket upgrade carries an Origin header: allow it ([security] table).
  python3 - "$STACK/mediator/conf/mediator.toml" <<'PY'
import sys
p = sys.argv[1]
lines = [l for l in open(p).read().splitlines() if not l.startswith("cors_allow_origin")]
m = next((i for i, l in enumerate(lines) if l.startswith("# cors_allow_origin")), None)
if m is None: m = lines.index("[security]")
lines.insert(m + 1, 'cors_allow_origin = "*"')
open(p, "w").write("\n".join(lines) + "\n")
PY
  [ -f "$STACK/mediator/conf/atm-functions.lua" ] || cp "$LAB/bin/atm-functions.lua" "$STACK/mediator/conf/" 2>/dev/null || true
  (cd "$STACK/mediator" && start_bg mediator "$MEDIATOR_BIN" -c "$STACK/mediator/conf/mediator.toml")
  wait_http "http://127.0.0.1:$MED_PORT/mediator/v1/livez" 40
  wait_public "$MED_HOST"

  log "DID host :$DIDS_PORT"
  cat > "$STACK/dids/recipe.toml" <<EOF
[deployment]
service = "daemon"
vta_mode = "self-managed"

[output]
config_path = "$STACK/dids/config.toml"

[server]
host = "127.0.0.1"
port = $DIDS_PORT
log_level = "info"
log_format = "text"
data_dir = "$STACK/dids/data"

[identity]
public_url = "https://$DIDS_HOST"
mediator_did = "$MED_DID"
transport = "didcomm"

[daemon]
enable_control = true
enable_server  = true
enable_witness = true
enable_watcher = false

[secrets]
backend = "plaintext"
confirm_plaintext = true

[admin]
mode = "generate"
EOF
  ( umask 077; "$WEBVH_BIN" setup --from "$STACK/dids/recipe.toml" --non-interactive > "$STACK/dids/setup-output.txt" 2>&1 ) \
    || { grep -v -i "private" "$STACK/dids/setup-output.txt" | tail -20 >&2; die "did host setup failed"; }
  start_bg dids "$WEBVH_BIN" --config "$STACK/dids/config.toml"
  wait_port "$DIDS_PORT" 20; wait_public "$DIDS_HOST"
  DIDS_DID=""
  for _ in $(seq 1 20); do
    DIDS_DID=$(curl -fsS -m 6 "https://$DIDS_HOST/.well-known/did.jsonl" 2>/dev/null | tail -1 \
      | python3 -c 'import sys,json; d=json.loads(sys.stdin.read()); print((d.get("state") or d).get("id",""))' 2>/dev/null || true)
    [ -n "$DIDS_DID" ] && break; sleep 2
  done
  [ -n "$DIDS_DID" ] || die "the DID host's own DID did not resolve"

  log "VTAs (member :$MEMBER_PORT, community :$COMMUNITY_PORT)"
  MEMBER_ADMIN=$(pnm_profile member); COMMUNITY_ADMIN=$(pnm_profile community)
  [ -n "$MEMBER_ADMIN" ] && [ -n "$COMMUNITY_ADMIN" ] || die "pnm setup minted no admin did:key"
  MEMBER_DID=$(setup_vta member $MEMBER_PORT "$MEMBER_HOST" "$MEMBER_ADMIN")
  COMMUNITY_DID=$(setup_vta community $COMMUNITY_PORT "$COMMUNITY_HOST" "$COMMUNITY_ADMIN" simulated)
  [ -n "$MEMBER_DID" ] && [ -n "$COMMUNITY_DID" ] || die "a VTA printed no DID (see $STACK/logs/*-setup.log)"
  # The DID host takes a VTA's persona mints only with an ACL row for it (offline, before start).
  for d in "$MEMBER_DID" "$COMMUNITY_DID"; do
    stop_port "$DIDS_PORT"
    "$WEBVH_BIN" add-acl --config "$STACK/dids/config.toml" --did "$d" --role owner --label vta > /dev/null 2>&1 || true
  done
  start_bg dids "$WEBVH_BIN" --config "$STACK/dids/config.toml"; wait_port "$DIDS_PORT" 20
  start_bg member "$VTA_BIN" --config "$STACK/member/config.toml"
  start_bg community "$VTA_BIN" --config "$STACK/community/config.toml"
  wait_port $MEMBER_PORT 60; wait_port $COMMUNITY_PORT 60
  wait_public "$MEMBER_HOST"; wait_public "$COMMUNITY_HOST"
  for n in member community; do
    export PNM_HOME="$STACK/pnm-$n"
    did=$([ $n = member ] && echo "$MEMBER_DID" || echo "$COMMUNITY_DID")
    "$PNM_BIN" setup continue "$n" --vta-did "$did" > "$STACK/logs/pnm-$n-continue.log" 2>&1 \
      || { tail -20 "$STACK/logs/pnm-$n-continue.log" >&2; die "pnm setup continue $n failed"; }
    # A sealed VTA takes no offline commands: the DID host is registered online, through pnm.
    # Asked again for up to two minutes: a VTA still connecting to its mediator cannot be reached yet.
    local ok="" ; for _ in $(seq 1 12); do
      "$PNM_BIN" --vta "$n" did-mgmt servers add --id dids --did "$DIDS_DID" --label "pay-lab DID host" \
        > "$STACK/logs/$n-servers.log" 2>&1 && { ok=1; break; }
      grep -q "would not accept messages" "$STACK/logs/$n-servers.log" || break
      sleep 10
    done
    [ -n "$ok" ] || { tail -8 "$STACK/logs/$n-servers.log" >&2; die "registering the DID host on $n failed"; }
  done
  # LAB SETTING (declared): the app collects its persona's messages itself and does not send
  # vta/collection/claim/0.1 (VTI-NTF-082), so with collection by default on, the member's VTA
  # races the phone for the persona's inbox and can take (and refuse) the community's
  # credential-exchange/issue, leaving the join on "Sent — … is deciding". Upstream's own advice
  # (docs/02-vta/collection.md): disable it while a client that collects without claiming is in use.
  export PNM_HOME="$STACK/pnm-member"
  "$PNM_BIN" --vta member collection disable --context vta > "$STACK/logs/member-collection.log" 2>&1 \
    || { tail -8 "$STACK/logs/member-collection.log" >&2; die "disabling collection by default on member failed"; }
  export PNM_HOME="$STACK/pnm-community"

  log "VTC :$VTC_PORT (level 1, single administrator, payments)"
  mkdir -p "$STACK/vtc"
  SETUP_OUT=$("$VTC_BIN" setup --setup-key-out "$STACK/vtc/setup-key.json" --context vtc 2>&1) || true
  SETUP_DID=$(grep -o 'did:key:z[A-Za-z0-9]*' "$STACK/vtc/setup-key.json" 2>/dev/null | head -1 || true)
  [ -n "$SETUP_DID" ] || SETUP_DID=$(printf '%s\n' "$SETUP_OUT" | grep -o 'did:key:z[A-Za-z0-9]*' | head -1)
  [ -n "$SETUP_DID" ] || die "vtc setup phase 1 minted no setup key: $SETUP_OUT"
  "$PNM_BIN" --vta community contexts create --id vtc --name "VTC" --admin-did "$SETUP_DID" --admin-expires 4h --admin-handoff \
    > "$STACK/logs/vtc-context.log" 2>&1 || { cat "$STACK/logs/vtc-context.log" >&2; die "pnm contexts create failed"; }
  cat > "$STACK/vtc/setup.toml" <<EOF
config_path    = "$STACK/vtc/config.toml"
base_url       = "https://$VTC_HOST"
vta_did        = "$COMMUNITY_DID"
setup_key_file = "$STACK/vtc/setup-key.json"
context        = "vtc"
single_admin_mode   = true
key_assurance_level = 1

[messaging]
mediator_did = "$MED_DID"
transports   = ["didcomm", "tsp"]
mediator_url = "https://$MED_HOST"

[secrets]
backend = "plaintext"
EOF
  (cd "$STACK/vtc" && "$VTC_BIN" setup --from setup.toml > "$STACK/logs/vtc-setup.log" 2>&1) \
    || { tail -40 "$STACK/logs/vtc-setup.log" >&2; die "vtc setup --from failed"; }
  VTC_DID=$(grep '^vtc_did=' "$STACK/logs/vtc-setup.log" | cut -d= -f2 | head -1)
  [ -n "$VTC_DID" ] || VTC_DID=$(grep -o 'did:webvh:[A-Za-z0-9.%:_-]*' "$STACK/logs/vtc-setup.log" | head -1)
  INSTALL_URL=$(grep '^install_url=' "$STACK/logs/vtc-setup.log" | cut -d= -f2- | head -1)
  CLAIM_CODE=$(grep '^claim_code=' "$STACK/logs/vtc-setup.log" | cut -d= -f2- | head -1)
  [ -n "$VTC_DID" ] || die "vtc setup printed no vtc_did"
  # setup writes host 0.0.0.0, port 8200 (another lab's VTC may hold 8200 on this Mac): 127.0.0.1 and our port.
  sed -i.bak '/^\[server\]/,/^\[/ { s/^host = .*/host = "127.0.0.1"/; s/^port = .*/port = '"$VTC_PORT"'/; }' "$STACK/vtc/config.toml"; rm -f "$STACK/vtc/config.toml.bak"
  # The community's name, as the plan's drawings name it (top-level key: before the first table).
  grep -q '^vtc_name' "$STACK/vtc/config.toml" || { printf 'vtc_name = "%s"\n' "${COMMUNITY_NAME:-Riverside FC}" | cat - "$STACK/vtc/config.toml" > "$STACK/vtc/config.toml.new" && mv "$STACK/vtc/config.toml.new" "$STACK/vtc/config.toml"; }
  # Groups (the paying group) mint their keys in the community's own context at its VTA.
  grep -q '^\[groups\]' "$STACK/vtc/config.toml" || printf '\n[groups]\ncontext = "vtc"\n' >> "$STACK/vtc/config.toml"
  grep -q '^\[payments\]' "$STACK/vtc/config.toml" || printf '\n[payments]\ncontext = "vtc"\n' >> "$STACK/vtc/config.toml"
  # The VTC's own entry at its VTA: groups' keys and the seven payment-* capabilities in its context.
  "$PNM_BIN" --vta community acl create --did "$VTC_DID" --role initiator --contexts vtc \
    --capabilities key-mint,credential-write,vault-write,sign-document,payment-instrument-read,payment-instrument-manage,payment-policy-manage,payment-pay,payment-request,payment-history-read,payment-history-export \
    --label "community (groups, payments)" > "$STACK/logs/vtc-acl.log" 2>&1 || { tail -8 "$STACK/logs/vtc-acl.log" >&2; die "the VTC's entry at its VTA failed"; }
  start_bg vtc "$VTC_BIN" --config "$STACK/vtc/config.toml"
  wait_port $VTC_PORT 60; wait_public "$VTC_HOST"

  cat > "$STACK/stack.env" <<EOF
TUNNEL_PROVIDER=${TUNNEL_PROVIDER:-ngrok}
MEDIATOR_DID=$MED_DID
MEDIATOR_URL=https://$MED_HOST
DIDS_DID=$DIDS_DID
DIDS_URL=https://$DIDS_HOST
MEMBER_VTA_DID=$MEMBER_DID
MEMBER_VTA_URL=https://$MEMBER_HOST
COMMUNITY_VTA_DID=$COMMUNITY_DID
COMMUNITY_VTA_URL=https://$COMMUNITY_HOST
VTC_DID=$VTC_DID
VTC_URL=https://$VTC_HOST
VTC_INSTALL_URL=$INSTALL_URL
VTC_CLAIM_SECRET=$CLAIM_CODE
PNM_HOME_MEMBER=$STACK/pnm-member
PNM_HOME_COMMUNITY=$STACK/pnm-community
EOF
  log "up"; cat "$STACK/stack.env"
}

status() {
  for p in redis:$REDIS_PORT mediator:$MED_PORT dids:$DIDS_PORT member:$MEMBER_PORT community:$COMMUNITY_PORT vtc:$VTC_PORT; do
    n=${p%%:*}; port=${p##*:}; pid=$(pid_of_port "$port")
    printf '  %-10s :%-5s %s\n' "$n" "$port" "${pid:+up (pid $pid)}${pid:-DOWN}"
  done
  for f in "$TUN"/*.pid; do
    [ -f "$f" ] || continue
    n=$(basename "$f" .pid); kill -0 "$(cat "$f")" 2>/dev/null && s=up || s=DOWN
    printf '  tunnel %-10s %s %s\n' "$n" "$s" "$(tunnel_url "$n")"
  done
  [ -f "$STACK/stack.env" ] && { echo; cat "$STACK/stack.env"; }
}


# The simulator runs on the mini; the runner runs beside it. Everything the lab exposes is a public
# tunnel, so the mini needs only: the lab's state (stack.env, lab-state.json, the member VTA's pnm
# profile), pnm itself, the e2e folder, and the app's own mediator, which is 127.0.0.1:3010 here and
# is put on the mini's loopback with ssh -R.
# The tunnel's public URL: from ngrok's local API, or from cloudflared's log.
tunnel_url() {
  if [ "${TUNNEL_PROVIDER:-ngrok}" = ngrok ]; then h=$(ngrok_host "$1"); [ -n "$h" ] && echo "https://$h"; return 0; fi
  [ -f "$TUN/$1.pid" ] && kill -0 "$(cat "$TUN/$1.pid")" 2>/dev/null && grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$TUN/$1.log" | head -1
  return 0
}
MINI="${MINI:-}"; MINI_DIR="${MINI_DIR:-agent-pay}"
need_mini() { [ -n "$MINI" ] || die "set MINI to the simulator machine's ssh host"; }
sync_mini() {
  need_mini
  local repo; repo="$(cd "$HERE/../../.." && pwd)"
  ssh "$MINI" "mkdir -p $MINI_DIR/stack $MINI_DIR/bin $MINI_DIR/repo/scripts/openvtc/local-vti-stack $MINI_DIR/app"
  rsync -a --delete "$STACK/stack.env" "$STACK/lab-state.json" "$STACK/pnm-member" "$MINI:$MINI_DIR/stack/" 2>/dev/null \
    || rsync -a "$STACK/stack.env" "$STACK/pnm-member" "$MINI:$MINI_DIR/stack/"
  rsync -a "$LAB/bin/pnm" "$MINI:$MINI_DIR/bin/pnm"
  rsync -a --delete --exclude node_modules "$repo/e2e/" "$MINI:$MINI_DIR/repo/e2e/"
  # The active brand's pack, at the same path: the runner reads its link scheme and app name there.
  local brand; brand=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['brand'])" "$repo/brands/active.json")
  ssh "$MINI" "mkdir -p $MINI_DIR/repo/brands/$brand"
  rsync -a "$repo/brands/active.json" "$MINI:$MINI_DIR/repo/brands/"
  rsync -a "$repo/brands/$brand/brand.json" "$MINI:$MINI_DIR/repo/brands/$brand/"
  rsync -a "$repo/scripts/openvtc/local-vti-stack/enrol-manager.sh" "$MINI:$MINI_DIR/repo/scripts/openvtc/local-vti-stack/"
  ssh "$MINI" "cd $MINI_DIR/repo/e2e && [ -d node_modules ] || cp -c -R \$HOME/keyring/e2e/node_modules node_modules"
  # The app is shipped on its own (one build at a time): no zips here.
  echo "synced to $MINI:~/$MINI_DIR"
}
mini_tunnel() { # up|down: the app mediator (3010) on the mini's loopback
  need_mini
  local pidf="$LAB/appmed/ssh-R.pid"
  if [ "$1" = down ]; then [ -f "$pidf" ] && kill "$(cat "$pidf")" 2>/dev/null; rm -f "$pidf"; return 0; fi
  [ -f "$pidf" ] && kill -0 "$(cat "$pidf")" 2>/dev/null && { echo "mini tunnel up (pid $(cat "$pidf"))"; return 0; }
  nohup ssh -N -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -R 3010:127.0.0.1:3010 "$MINI" > "$LAB/appmed/ssh-R.log" 2>&1 &
  echo $! > "$pidf"; sleep 3
  ssh "$MINI" 'curl -s -o /dev/null -w "mini sees the app mediator: HTTP %{http_code}\n" http://127.0.0.1:3010/' || true
}

case "${1:-}" in
  up) up ;;
  sync-mini) sync_mini ;;
  mini-tunnel) mini_tunnel "${2:-up}" ;;
  down) down; [ "${2:-}" = keep-tunnels ] || down_tunnels ;;
  tunnels) for n in mediator dids member community vtc; do printf '%-10s ' $n; u=$(tunnel_url "$n"); echo "${u:-down}"; done ;;
  status) status ;;
  "") sed -n '2,13p' "$0"; exit 1 ;;
  *) exec node "$HERE/lab-admin.mjs" "$@" ;;
esac
