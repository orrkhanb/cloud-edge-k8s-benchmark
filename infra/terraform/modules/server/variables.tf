variable "name"               { type = string }
variable "vpc_id"             { type = string }
variable "subnet_id"          { type = string }
variable "key_name"           { type = string }
variable "instance_type"      { type = string; default = "t3.small" }
variable "availability_zone"  { type = string }
variable "region_env"         { type = string; description = "e.g. eu-frankfurt" }
variable "region_label"       { type = string; description = "Human-readable, e.g. EU — Frankfurt" }
variable "deployment_tier"    { type = string; default = "cloud" }
variable "latitude"           { type = number }
variable "longitude"          { type = number }
variable "image_tag"          { type = string; default = "latest" }
variable "registry"           { type = string; default = "ghcr.io/orrkhanb" }
variable "admin_cidrs"        { type = list(string); default = ["0.0.0.0/0"] }
variable "prometheus_scrape_cidrs" { type = list(string); default = [] }
variable "tags"               { type = map(string); default = {} }
