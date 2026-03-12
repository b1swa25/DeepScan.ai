#!/bin/bash

# Navigate to the backend directory
cd "$(dirname "$0")"

echo "Checking Python environment..."

# Check if venv directory exists
if [ ! -d "venv" ]; then
    echo "Virtual environment not found. Attempting to create one..."
    
    # Try to install required system packages if not present on Debian/Ubuntu
    if ! dpkg -l | grep -q python3.12-venv; then
        echo "Installing python3.12-venv (requires sudo)..."
        sudo apt update
        sudo apt install -y python3.12-venv python3-venv
    fi

    # Create the virtual environment
    python3 -m venv venv
    if [ $? -ne 0 ]; then
        echo "Failed to create virtual environment. Please check your Python installation."
        exit 1
    fi
    echo "Virtual environment created."
fi

# Activate the virtual environment
source venv/bin/activate

# Install requirements
echo "Installing dependencies..."
pip install -r requirements.txt

# Start the server
echo "Starting DeepScan API Server..."
python main.py
