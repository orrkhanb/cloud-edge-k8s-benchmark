terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

# ── Security group ────────────────────────────────────────────────────────────

resource "aws_security_group" "benchmark" {
  name        = "${var.name}-benchmark"
  description = "GeoEdge benchmark node — ${var.region_label}"
  vpc_id      = var.vpc_id

  ingress {
    description = "Benchmark API"
    from_port   = 8080
    to_port     = 8080
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Frontend"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Prometheus remote scrape (optional)"
    from_port   = 9090
    to_port     = 9090
    protocol    = "tcp"
    cidr_blocks = var.prometheus_scrape_cidrs
  }

  ingress {
    description = "Grafana"
    from_port   = 3001
    to_port     = 3001
    protocol    = "tcp"
    cidr_blocks = var.admin_cidrs
  }

  ingress {
    description = "SSH"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = var.admin_cidrs
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.tags, { Name = "${var.name}-benchmark-sg" })
}

# ── EC2 instance ──────────────────────────────────────────────────────────────

data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

resource "aws_instance" "benchmark" {
  ami                         = data.aws_ami.ubuntu.id
  instance_type               = var.instance_type
  subnet_id                   = var.subnet_id
  vpc_security_group_ids      = [aws_security_group.benchmark.id]
  key_name                    = var.key_name
  associate_public_ip_address = true

  root_block_device {
    volume_type           = "gp3"
    volume_size           = 20
    delete_on_termination = true
    encrypted             = true
  }

  user_data = templatefile("${path.module}/templates/userdata.sh.tpl", {
    region_env     = var.region_env
    zone           = var.availability_zone
    tier           = var.deployment_tier
    location_label = var.region_label
    latitude       = var.latitude
    longitude      = var.longitude
    image_tag      = var.image_tag
    registry       = var.registry
  })

  tags = merge(var.tags, {
    Name           = "${var.name}-benchmark"
    Region         = var.region_env
    DeploymentTier = var.deployment_tier
  })

  lifecycle {
    ignore_changes = [ami]
  }
}

# ── Elastic IP ────────────────────────────────────────────────────────────────

resource "aws_eip" "benchmark" {
  instance = aws_instance.benchmark.id
  domain   = "vpc"
  tags     = merge(var.tags, { Name = "${var.name}-eip" })
}
