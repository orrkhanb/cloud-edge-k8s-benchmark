variable "eu_aws_region" {
  description = "AWS region for the EU node"
  type        = string
  default     = "eu-central-1"
}

variable "apac_aws_region" {
  description = "AWS region for the APAC node"
  type        = string
  default     = "ap-southeast-1"
}

variable "instance_type" {
  description = "EC2 instance type — t3.small is sufficient for benchmark loads"
  type        = string
  default     = "t3.small"
}

variable "key_pair_name" {
  description = "EC2 key pair name for SSH access"
  type        = string
}

variable "container_registry" {
  description = "Container registry prefix, e.g. ghcr.io/orrkhanb"
  type        = string
  default     = "ghcr.io/orrkhanb"
}

variable "image_tag" {
  description = "Docker image tag to deploy"
  type        = string
  default     = "latest"
}

variable "admin_cidrs" {
  description = "CIDR blocks allowed to SSH and access Grafana"
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "common_tags" {
  description = "Tags applied to all resources"
  type        = map(string)
  default = {
    Project   = "geoedge-benchmark"
    ManagedBy = "terraform"
  }
}
