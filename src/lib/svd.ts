/**
 * Symmetric eigendecomposition via cyclic Jacobi rotations.
 * Input matrix `a` is treated as n×n row-major and is destroyed.
 * Returns eigenvalues (descending) and eigenvectors as columns of `vecs`.
 */
export function jacobiEig(
  a: Float64Array,
  n: number,
): { vals: Float64Array; vecs: Float64Array } {
  const v = new Float64Array(n * n);
  for (let i = 0; i < n; i++) v[i * n + i] = 1;

  const maxSweeps = 60;
  const tol = 1e-12;

  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    // Sum of squared off-diagonals
    let off = 0;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const x = a[p * n + q];
        off += x * x;
      }
    }
    if (off < tol) break;

    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = a[p * n + q];
        if (Math.abs(apq) < 1e-18) continue;
        const app = a[p * n + p];
        const aqq = a[q * n + q];
        const theta = (aqq - app) / (2 * apq);
        const sgn = theta >= 0 ? 1 : -1;
        const t = sgn / (Math.abs(theta) + Math.sqrt(1 + theta * theta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        a[p * n + p] = app - t * apq;
        a[q * n + q] = aqq + t * apq;
        a[p * n + q] = 0;
        a[q * n + p] = 0;

        for (let i = 0; i < n; i++) {
          if (i === p || i === q) continue;
          const aip = a[i * n + p];
          const aiq = a[i * n + q];
          const newAip = c * aip - s * aiq;
          const newAiq = s * aip + c * aiq;
          a[i * n + p] = newAip;
          a[p * n + i] = newAip;
          a[i * n + q] = newAiq;
          a[q * n + i] = newAiq;
        }

        for (let i = 0; i < n; i++) {
          const vip = v[i * n + p];
          const viq = v[i * n + q];
          v[i * n + p] = c * vip - s * viq;
          v[i * n + q] = s * vip + c * viq;
        }
      }
    }
  }

  const vals = new Float64Array(n);
  for (let i = 0; i < n; i++) vals[i] = a[i * n + i];

  // Sort descending
  const idx = Array.from({ length: n }, (_, i) => i);
  idx.sort((i, j) => vals[j] - vals[i]);
  const sortedVals = new Float64Array(n);
  const sortedVecs = new Float64Array(n * n);
  for (let k = 0; k < n; k++) {
    sortedVals[k] = vals[idx[k]];
    for (let i = 0; i < n; i++) {
      sortedVecs[i * n + k] = v[i * n + idx[k]];
    }
  }
  return { vals: sortedVals, vecs: sortedVecs };
}

/**
 * Thin SVD via covariance method.
 *
 * Computes `A = U · diag(q) · Vᵀ` where:
 *   - A is m×n with m ≥ n, given row-major in `a`
 *   - U is m×n (returned row-major)
 *   - q is length n (singular values, descending)
 *   - V is n×n (returned row-major, columns are right singular vectors)
 *
 * Time is dominated by AᵀA which is O(m·n²/2).
 */
export function svd(
  a: Float64Array,
  m: number,
  n: number,
): { u: Float64Array; q: Float64Array; v: Float64Array } {
  // C = AᵀA, symmetric n×n
  const c = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let sum = 0;
      for (let k = 0; k < m; k++) {
        sum += a[k * n + i] * a[k * n + j];
      }
      c[i * n + j] = sum;
      c[j * n + i] = sum;
    }
  }

  const { vals, vecs: v } = jacobiEig(c, n);

  const q = new Float64Array(n);
  for (let i = 0; i < n; i++) q[i] = Math.sqrt(Math.max(0, vals[i]));

  // U = A · V · diag(1/q)
  const u = new Float64Array(m * n);
  for (let k = 0; k < n; k++) {
    const inv = q[k] > 1e-10 ? 1 / q[k] : 0;
    for (let i = 0; i < m; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) {
        sum += a[i * n + j] * v[j * n + k];
      }
      u[i * n + k] = sum * inv;
    }
  }

  return { u, q, v };
}

/**
 * Reconstruct rank-N approximation of A from its (cached) SVD.
 *
 * `out[i,j] = Σ_{k<N} u[i,k] · q[k] · v[j,k]`
 *
 * Output is written into `out` (must be length m·n). Values are clamped to
 * the [0, 255] integer range and written as uint8.
 */
export function reconstructRank(
  u: Float64Array,
  q: Float64Array,
  v: Float64Array,
  m: number,
  n: number,
  rank: number,
  out: Uint8ClampedArray,
): void {
  const k = Math.min(rank, q.length);
  // Pre-scale: w[i, r] = u[i, r] · q[r]
  const w = new Float64Array(m * k);
  for (let r = 0; r < k; r++) {
    const qr = q[r];
    for (let i = 0; i < m; i++) {
      w[i * k + r] = u[i * n + r] * qr;
    }
  }

  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      let sum = 0;
      for (let r = 0; r < k; r++) {
        sum += w[i * k + r] * v[j * n + r];
      }
      out[i * n + j] = Math.max(0, Math.min(255, Math.round(sum)));
    }
  }
}
