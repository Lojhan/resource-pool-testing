import { GenericObjectPool } from '@lojhan/resource-pool'

const formatNumber = (num) => {
  return new Intl.NumberFormat('en-US').format(num)
}

const runBenchmark = (name, fn, iterations) => {
  console.log(`Running: ${name} (${formatNumber(iterations)} iterations)...`)
  
  // Warmup
  for (let i = 0; i < 100; i++) {
    try { fn() } catch (e) {}
  }

  const start = performance.now()
  
  for (let i = 0; i < iterations; i++) {
    fn()
  }
  
  const end = performance.now()
  const duration = end - start
  const opsPerSec = Math.floor(iterations / (duration / 1000))
  
  console.log(`  Duration: ${duration.toFixed(2)}ms`)
  console.log(`  Ops/sec:  ${formatNumber(opsPerSec)}`)
  console.log('')
}

console.log('=== GenericObjectPool Benchmark ===\n')

// 1. Creation time
const creationIterations = 50000
const largeResourceSet = Array.from({ length: 100 }, (_, i) => ({ id: i }))
runBenchmark('Pool Creation (100 resources)', () => {
  new GenericObjectPool(largeResourceSet)
}, creationIterations)

// Setup for operational benchmarks
const poolSize = 10000
const resources = Array.from({ length: poolSize }, (_, i) => ({ id: i }))
const pool = new GenericObjectPool(resources)

// 2. Acquire/Release cycle (Optimal case)
runBenchmark('Acquire + Release (Single item)', () => {
  const r = pool.acquire()
  pool.release(r)
}, 1_000_000)

// 3. Available Count check
runBenchmark('availableCount()', () => {
  pool.availableCount()
}, 10_000_000)

// 4. Operations under contention (simulated by draining half the pool first)
const drainedResources = []
for(let i=0; i<poolSize/2; i++) {
    drainedResources.push(pool.acquire())
}

runBenchmark('Acquire + Release (50% utilization)', () => {
    const r = pool.acquire()
    pool.release(r)
}, 1_000_000)

// Cleanup
drainedResources.forEach(r => pool.release(r))
