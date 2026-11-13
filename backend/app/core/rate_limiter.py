from collections import defaultdict
import time
from fastapi import HTTPException, Request, status


class SimpleRateLimiter:
    """In-memory sliding window rate limiter per client IP address."""

    def __init__(self, max_requests: int = 5, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.requests: dict[str, list[float]] = defaultdict(list)

    def check_rate_limit(self, request: Request) -> None:
        client_ip = request.client.host if request.client else "unknown"
        now = time.time()
        window_start = now - self.window_seconds

        # Clean timestamps outside window
        valid_timestamps = [t for t in self.requests[client_ip] if t > window_start]
        self.requests[client_ip] = valid_timestamps

        if len(valid_timestamps) >= self.max_requests:
            retry_after = int(self.window_seconds - (now - valid_timestamps[0]))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many login attempts. Please wait {max(retry_after, 1)} seconds before trying again.",
                headers={"Retry-After": str(max(retry_after, 1))},
            )

        self.requests[client_ip].append(now)


# Global login rate limiter instance: 5 requests per 60 seconds
login_rate_limiter = SimpleRateLimiter(max_requests=5, window_seconds=60)
