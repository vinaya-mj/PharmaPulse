import socket
import ssl

hosts = [
    "seen.rn0udpf.mongodb.net",
    "ac-t7qkp2d-shard-00-00.rn0udpf.mongodb.net",
    "ac-t7qkp2d-shard-00-01.rn0udpf.mongodb.net",
    "ac-t7qkp2d-shard-00-02.rn0udpf.mongodb.net",
]

for host in hosts:
    try:
        ip = socket.gethostbyname(host)
        print(f"DNS resolved {host} -> {ip}")
    except Exception as e:
        print(f"DNS FAILED for {host}: {e}")

print("\nTesting TCP connection and SSL handshake to shard-00-00:27017...")
target_host = "ac-t7qkp2d-shard-00-00.rn0udpf.mongodb.net"
port = 27017

try:
    sock = socket.create_connection((target_host, port), timeout=5)
    print(f"TCP socket connected to {target_host}:{port} successfully!")
    
    # Attempt SSL handshake using standard SSL context
    ctx = ssl.create_default_context()
    with ctx.wrap_socket(sock, server_hostname=target_host) as ssock:
        print(f"SSL Handshake Successful! Cipher: {ssock.cipher()}, TLS Version: {ssock.version()}")
except Exception as e:
    print(f"Connection or SSL failed: {type(e).__name__}: {e}")
