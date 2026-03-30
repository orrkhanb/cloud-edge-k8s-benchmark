output "eu_server_ip"  { value = module.eu_server.public_ip }
output "eu_benchmark_url" { value = module.eu_server.benchmark_url }

output "apac_server_ip" { value = module.apac_server.public_ip }
output "apac_benchmark_url" { value = module.apac_server.benchmark_url }

output "frontend_env" {
  description = "Paste into frontend/.env.production for the build"
  value = <<-EOT
    VITE_EU_SERVER_URL=${module.eu_server.benchmark_url}
    VITE_APAC_SERVER_URL=${module.apac_server.benchmark_url}
  EOT
}
