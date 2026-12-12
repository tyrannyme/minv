#!/usr/bin/env bash
# Check version requirements on every ELF, including shared libraries and extension helpers.
set -euo pipefail
export LC_ALL=C
root=${1:?Pass the extracted Linux app directory}
floor=$(
  find "$root" -type f -print0 |
    # Two -0 flags separate both the path and the file description with NULs.
    xargs -0 -r file -0 -0 -- |
    while IFS= read -r -d '' path && IFS= read -r -d '' description; do
      if [[ $description == ELF* ]]; then
        printf '%s\0' "$path"
      fi
    done |
    xargs -0 -r readelf --wide --version-info -- |
    grep -oE 'Name: GLIBC_[[:alnum:]_.]+' | sort -uV | tail -1
)
echo "Highest glibc requirement: ${floor#Name: }"
[[ $(printf '%s\n' "${floor#Name: GLIBC_}" 2.28 | sort -V | tail -1) == 2.28 ]]
