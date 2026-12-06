#!/usr/bin/env bash
# Alternative store build with the Relate CLI instead of Node.
# Install the CLI first: curl -sSfL https://relatedb.ai/install.sh | bash
# (npm run build:store does the same thing through @relate/relate and needs no CLI.)
set -euo pipefail
cd "$(dirname "$0")/.."
rm -f data/freeroute.rl
relate query --database data/freeroute.rl --mode table < data/seed.cypher
echo "Built data/freeroute.rl"
