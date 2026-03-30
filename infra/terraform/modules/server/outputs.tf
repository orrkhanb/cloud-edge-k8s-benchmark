output "public_ip"     { value = aws_eip.benchmark.public_ip }
output "instance_id"   { value = aws_instance.benchmark.id }
output "benchmark_url" { value = "http://${aws_eip.benchmark.public_ip}:8080" }
