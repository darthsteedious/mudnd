class Terminal {
  constructor() {
    this.output = document.getElementById('output');
    this.input = document.getElementById('input');
    this.socket = null;
    this.commandHistory = [];
    this.historyIndex = -1;

    this.connect();
    this.setupEventListeners();
  }

  connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;

    this.socket = new WebSocket(wsUrl);

    this.socket.onopen = () => {
      this.print('Connected to MUDND server.', 'info');
    };

    this.socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleMessage(data);
      } catch (error) {
        this.print('Error parsing message', 'error');
      }
    };

    this.socket.onclose = () => {
      this.print('Disconnected from server.', 'error');
    };

    this.socket.onerror = () => {
      this.print('Connection error.', 'error');
    };
  }

  handleMessage(data) {
    switch (data.type) {
      case 'welcome':
        this.print(data.message, 'info');
        break;
      case 'output':
        this.print(data.message, data.success ? 'success' : 'error');
        break;
      case 'error':
        this.print(data.message, 'error');
        break;
    }
  }

  print(text, className = '') {
    const line = document.createElement('div');
    line.className = 'line';
    if (className) {
      line.classList.add(className);
    }

    // Convert markdown-style bold to styled spans
    const formatted = text.replace(/\*\*(.+?)\*\*/g, '<span class="room-name">$1</span>');
    line.textContent = formatted;

    this.output.appendChild(line);
    this.scrollToBottom();
  }

  sendCommand(command) {
    if (!command.trim()) return;

    // Show command in output
    this.print(`> ${command}`);

    // Send to server
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({
        type: 'command',
        payload: command
      }));
    }

    // Add to history
    this.commandHistory.push(command);
    this.historyIndex = this.commandHistory.length;
  }

  setupEventListeners() {
    this.input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        const command = this.input.value;
        this.sendCommand(command);
        this.input.value = '';
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (this.historyIndex > 0) {
          this.historyIndex--;
          this.input.value = this.commandHistory[this.historyIndex];
        }
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (this.historyIndex < this.commandHistory.length - 1) {
          this.historyIndex++;
          this.input.value = this.commandHistory[this.historyIndex];
        } else {
          this.historyIndex = this.commandHistory.length;
          this.input.value = '';
        }
      }
    });

    // Focus input on click anywhere in terminal
    this.output.addEventListener('click', () => {
      this.input.focus();
    });
  }

  scrollToBottom() {
    this.output.scrollTop = this.output.scrollHeight;
  }
}

// Initialize terminal when page loads
document.addEventListener('DOMContentLoaded', () => {
  new Terminal();
});