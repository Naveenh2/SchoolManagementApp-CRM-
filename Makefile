# Makefile for Prepdha School Next.js Application
# Supports both development and production environments

.PHONY: help install dev build start prod clean lint lint-fix type-check validate test db-setup db-migrate db-seed db-reset db-studio check-env

# Default target
help:
	@echo "Prepdha School Makefile"
	@echo "======================="
	@echo ""
	@echo "Development Targets:"
	@echo "  install     - Install dependencies and setup project"
	@echo "  dev         - Start development server"
	@echo "  lint        - Run ESLint"
	@echo "  lint-fix    - Fix ESLint issues"
	@echo "  type-check  - Run TypeScript type checking"
	@echo "  validate    - Run all validation checks"
	@echo "  test        - Run tests"
	@echo ""
	@echo "Database Targets:"
	@echo "  db-setup    - Setup database (generate client, run migrations)"
	@echo "  db-migrate  - Run database migrations"
	@echo "  db-seed     - Seed database with initial data"
	@echo "  db-reset    - Reset database and reseed"
	@echo "  db-studio   - Open Prisma Studio"
	@echo ""
	@echo "Production Targets:"
	@echo "  build       - Build production application"
	@echo "  start       - Start production server"
	@echo "  prod        - Build and start production server"
	@echo "  clean       - Clean build artifacts"
	@echo ""
	@echo "Utility Targets:"
	@echo "  check-env   - Check environment variables"

# Environment variables
NODE_ENV ?= development
PORT ?= 3000

# Development targets
install:
	@echo "Installing dependencies..."
	npm install
	@echo "Setting up project..."
	npm run postinstall
	@echo "Creating .env file if not exists..."
	@if [ ! -f .env ]; then cp .env.sample .env && echo "Created .env from .env.sample - please update with your values"; fi

dev:
	@echo "Starting development server..."
	NODE_ENV=$(NODE_ENV) npm run dev

lint:
	@echo "Running ESLint..."
	npm run lint

lint-fix:
	@echo "Fixing ESLint issues..."
	npm run lint:fix

type-check:
	@echo "Running TypeScript type checking..."
	npm run type-check

validate:
	@echo "Running all validation checks..."
	npm run validate

test:
	@echo "Running tests..."
	npm run test

# Database targets
db-setup:
	@echo "Setting up database..."
	npx prisma generate
	npx prisma migrate dev

db-migrate:
	@echo "Running database migrations..."
	npx prisma migrate dev

db-seed:
	@echo "Seeding database..."
	npm run seed:avatars
	npm run seed:google-books
	npm run seed:revision-notes

db-reset:
	@echo "Resetting database..."
	npx prisma migrate reset
	$(MAKE) db-seed

db-studio:
	@echo "Opening Prisma Studio..."
	npx prisma studio

# Production targets
build:
	@echo "Building production application..."
	NODE_ENV=production npm run build

start:
	@echo "Starting production server..."
	NODE_ENV=production PORT=$(PORT) npm run start

prod: build start

clean:
	@echo "Cleaning build artifacts..."
	rm -rf .next
	rm -rf node_modules/.cache
	find . -name "*.log" -delete


# Utility targets
check-env:
	@echo "Checking environment variables..."
	@if [ ! -f .env ]; then echo "❌ .env file not found. Run 'make install' first."; exit 1; fi
	@echo "✅ .env file exists"
	@if [ -z "$$DATABASE_URL" ]; then echo "❌ DATABASE_URL not set in .env"; exit 1; fi
	@echo "✅ Environment variables configured"
