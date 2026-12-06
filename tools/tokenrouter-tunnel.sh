#!/bin/bash
# tokenrouter-tunnel.sh — keep a stable egress IP for TokenRouter.
#
# TokenRouter keys are IP-locked (IP_NOT_ALLOWED). The home ISP changes its
# public IP, so instead we forward api.tokenrouter.com through the Hetzner box
# (fixed IP 136.243.112.214): localhost:18890 -> api.tokenrouter.com:443.
# tokenrouter-proxy.mjs then talks TLS to that local port with the real SNI.
#
# This wrapper restarts ssh immediately if it drops; wc-session-guardian only
# has to make sure the wrapper itself is alive (TCP check on port 18890).

HOST="${WC_TR_SSH_HOST:-waeyuk-hetzner}"
PORT="${WC_TR_TUNNEL_PORT:-18890}"

while true; do
  ssh -N \
    -o BatchMode=yes \
    -o ExitOnForwardFailure=yes \
    -o ServerAliveInterval=15 \
    -o ServerAliveCountMax=3 \
    -o ConnectTimeout=10 \
    -L "127.0.0.1:${PORT}:api.tokenrouter.com:443" \
    "$HOST"
  sleep 3
done
