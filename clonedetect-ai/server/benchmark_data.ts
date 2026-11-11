export const BENCHMARK_FILES = [
  {
    fileName: 'search_and_sorting.py',
    content: `"""
Module: search_and_sorting.py
Contains foundational computer science search and sort implementations.
"""

def binary_search(arr, target):
    """Perform classic binary search on a sorted list."""
    low = 0
    high = len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1

def quicksort_partition(items, low, high):
    """Standard Hoare partition scheme for quicksort."""
    pivot = items[high]
    i = low - 1
    for j in range(low, high):
        if items[j] <= pivot:
            i += 1
            items[i], items[j] = items[j], items[i]
    items[i + 1], items[high] = items[high], items[i + 1]
    return i + 1

def fibonacci_iterative(n):
    """Compute n-th Fibonacci number using bottom-up iteration."""
    if n <= 0:
        return 0
    elif n == 1:
        return 1
    prev, curr = 0, 1
    for _ in range(2, n + 1):
        prev, curr = curr, prev + curr
    return curr

def validate_user_email(email_str):
    """Validate email format with rudimentary regex checks."""
    import re
    pattern = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'
    return bool(re.match(pattern, email_str.strip()))
`
  },
  {
    fileName: 'clone_candidates.py',
    content: `"""
Module: clone_candidates.py
Contains implementations with known clone relationships for verification.
"""

def quicksort_partition_formatted(items, low, high):
    # Standard Hoare partition scheme for quicksort
    # Formatted slightly differently with spacing
    pivot = items[high]
    i = low - 1
    for j in range(low, high):
        if items[j] <= pivot:
            i += 1
            items[i], items[j] = items[j], items[i]
    items[i + 1], items[high] = items[high], items[i + 1]
    return i + 1

def bin_search(nums, key):
    """Renamed binary search implementation (Type 2 Clone candidate)."""
    left = 0
    right = len(nums) - 1
    while left <= right:
        middle = (left + right) // 2
        if nums[middle] == key:
            return middle
        elif nums[middle] < key:
            left = middle + 1
        else:
            right = middle - 1
    return -1

def fibonacci_memoized(n, memo=None):
    """Recursive Fibonacci with dynamic memoization (Type 4 Semantic Clone)."""
    if memo is None:
        memo = {}
    if n in memo:
        return memo[n]
    if n <= 0:
        return 0
    if n == 1:
        return 1
    memo[n] = fibonacci_memoized(n - 1, memo) + fibonacci_memoized(n - 2, memo)
    return memo[n]

def compute_checksum_crc32(payload_bytes):
    """Compute CRC32 checksum for binary payload (Negative Control)."""
    import zlib
    return zlib.crc32(payload_bytes)
`
  }
];
