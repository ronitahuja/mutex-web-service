const WebSocket = require('ws');

const ws = new WebSocket('ws://localhost:8080/ws/terminal/f66add7a-0cba-4bff-938c-c24761778d73');

ws.on('open', function open() {
  console.log('Connected');
  setTimeout(() => {
    ws.send('ls\r');
    setTimeout(() => {
      ws.send('mkdir my_test_dir\r');
      setTimeout(() => {
        ws.send('cd my_test_dir\r');
        setTimeout(() => {
          ws.send('pwd\r');
          setTimeout(() => {
            process.exit(0);
          }, 1000);
        }, 1000);
      }, 1000);
    }, 1000);
  }, 2000); // wait for container to be ready
});

ws.on('message', function incoming(data) {
  console.log('Received:', data.toString());
});
