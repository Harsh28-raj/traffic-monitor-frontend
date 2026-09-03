export class MockWebSocket {
  constructor(url) {
    this.url = url;
    this.callbacks = {};
    this.intervalId = null;
    
    // Simulate connection delay
    setTimeout(() => {
      this.triggerEvent('open');
      this.startSimulatingEvents();
    }, 500);
  }

  on(eventName, callback) {
    if (!this.callbacks[eventName]) {
      this.callbacks[eventName] = [];
    }
    this.callbacks[eventName].push(callback);
  }

  triggerEvent(eventName, data) {
    if (this.callbacks[eventName]) {
      this.callbacks[eventName].forEach(cb => cb(data));
    }
  }

  startSimulatingEvents() {
    const cameras = ['CAM-01', 'CAM-02', 'CAM-04', 'CAM-06'];
    const plates = ['DL8CAF5031', 'HR26BB1234', 'UP32AB1234', 'MH01AA9999'];
    
    this.intervalId = setInterval(() => {
      const randomCamera = cameras[Math.floor(Math.random() * cameras.length)];
      const randomPlate = plates[Math.floor(Math.random() * plates.length)];
      
      const mockEvent = {
        cameraId: randomCamera,
        plate_no: randomPlate,
        confidence: (Math.random() * (99 - 85) + 85).toFixed(1)
      };
      
      this.triggerEvent('message', mockEvent);
    }, 3000); // Every 3 seconds send a new detection
  }

  close() {
    clearInterval(this.intervalId);
    this.triggerEvent('close');
  }
}
