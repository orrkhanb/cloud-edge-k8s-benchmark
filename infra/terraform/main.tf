terraform {
  required_version = ">= 1.7.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Uncomment to use remote state (recommended for team use)
  # backend "s3" {
  #   bucket = "your-tfstate-bucket"
  #   key    = "geoedge-benchmark/terraform.tfstate"
  #   region = "eu-central-1"
  # }
}

# ── Providers — one per AWS region ───────────────────────────────────────────

provider "aws" {
  alias  = "eu"
  region = var.eu_aws_region
}

provider "aws" {
  alias  = "apac"
  region = var.apac_aws_region
}

# ── EU node (Frankfurt / eu-central-1) ───────────────────────────────────────

data "aws_vpc" "eu_default" {
  provider = aws.eu
  default  = true
}

data "aws_subnets" "eu" {
  provider = aws.eu
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.eu_default.id]
  }
}

module "eu_server" {
  source    = "./modules/server"
  providers = { aws = aws.eu }

  name               = "geoedge-eu"
  vpc_id             = data.aws_vpc.eu_default.id
  subnet_id          = tolist(data.aws_subnets.eu.ids)[0]
  key_name           = var.key_pair_name
  instance_type      = var.instance_type
  availability_zone  = "${var.eu_aws_region}a"

  region_env         = "eu-frankfurt"
  region_label       = "EU — Frankfurt"
  deployment_tier    = "cloud"
  latitude           = 50.1109
  longitude          = 8.6821

  image_tag          = var.image_tag
  registry           = var.container_registry
  admin_cidrs        = var.admin_cidrs

  tags = merge(var.common_tags, { Region = "eu-frankfurt" })
}

# ── APAC node (Singapore / ap-southeast-1) ───────────────────────────────────

data "aws_vpc" "apac_default" {
  provider = aws.apac
  default  = true
}

data "aws_subnets" "apac" {
  provider = aws.apac
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.apac_default.id]
  }
}

module "apac_server" {
  source    = "./modules/server"
  providers = { aws = aws.apac }

  name               = "geoedge-apac"
  vpc_id             = data.aws_vpc.apac_default.id
  subnet_id          = tolist(data.aws_subnets.apac.ids)[0]
  key_name           = var.key_pair_name
  instance_type      = var.instance_type
  availability_zone  = "${var.apac_aws_region}a"

  region_env         = "apac-singapore"
  region_label       = "APAC — Singapore"
  deployment_tier    = "edge"
  latitude           = 1.3521
  longitude          = 103.8198

  image_tag          = var.image_tag
  registry           = var.container_registry
  admin_cidrs        = var.admin_cidrs

  tags = merge(var.common_tags, { Region = "apac-singapore" })
}
