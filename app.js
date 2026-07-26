// ===== VOICE RECOGNITION MANAGER WITH COMPREHENSIVE DIAGNOSTICS =====

class VoiceRecognitionManager {
  constructor() {
    this.recognition = null;
    this.isListening = false;
    this.isSupported = false;
    this.audioContext = null;
    this.analyser = null;
    this.microphone = null;
    this.animationFrame = null;
    
    this.diagnostics = {
      browser: this.detectBrowser(),
      apiSupport: false,
      permissionStatus: 'unknown',
      lastError: null,
      attempts: 0,
      httpsStatus: window.location.protocol === 'https:' || window.location.hostname === 'localhost'
    };
    
    this.settings = {
      continuous: false,
      interimResults: false,
      language: 'ru-RU',
      maxAlternatives: 1
    };
    
    this.init();
  }

  detectBrowser() {
    const ua = navigator.userAgent;
    if (ua.indexOf('Edg') > -1) return 'Edge';
    if (ua.indexOf('Chrome') > -1) return 'Chrome';
    if (ua.indexOf('Safari') > -1) return 'Safari';
    if (ua.indexOf('Firefox') > -1) return 'Firefox';
    return 'Unknown';
  }

  async init() {
    this.logDiagnostic('🔧 Initializing voice recognition system...');
    
    // Check API support
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.diagnostics.apiSupport = false;
      this.isSupported = false;
      this.logDiagnostic('❌ Speech recognition not supported in ' + this.diagnostics.browser);
      this.showError('Speech recognition is not supported in ' + this.diagnostics.browser + '. Please use Chrome, Edge, or Safari.');
      return;
    }
    
    this.diagnostics.apiSupport = true;
    this.isSupported = true;
    this.logDiagnostic('✅ Speech recognition API is supported');
    
    // Check HTTPS
    if (!this.diagnostics.httpsStatus) {
      this.logDiagnostic('⚠️ Page is not served over HTTPS. Voice recognition may not work.');
      this.showWarning('Voice recognition requires HTTPS. This may be why it\'s not working.');
    }
    
    // Check microphone permission
    await this.checkPermission();
    
    // Initialize recognition
    this.setupRecognition();
    
    this.logDiagnostic('✅ Voice recognition system ready');
  }

  async checkPermission() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      this.diagnostics.permissionStatus = 'granted';
      this.logDiagnostic('✅ Microphone permission granted');
      return true;
    } catch (error) {
      this.diagnostics.permissionStatus = 'denied';
      this.diagnostics.lastError = error.message;
      this.logDiagnostic('🔴 Microphone permission denied: ' + error.message);
      return false;
    }
  }

  setupRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRecognition();
    
    this.recognition.continuous = this.settings.continuous;
    this.recognition.interimResults = this.settings.interimResults;
    this.recognition.lang = this.settings.language;
    this.recognition.maxAlternatives = this.settings.maxAlternatives;

    this.recognition.onstart = () => {
      this.isListening = true;
      this.logDiagnostic('👂 Listening for audio input...');
      this.updateMicButton('listening');
      showVoiceStatus('Listening...');
    };

    this.recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      const confidence = event.results[0][0].confidence;
      this.logDiagnostic('✅ Heard: "' + transcript + '" (confidence: ' + (confidence * 100).toFixed(0) + '%)');
      this.handleTranscript(transcript);
    };

    this.recognition.onerror = (event) => {
      this.diagnostics.lastError = event.error;
      this.handleError(event.error);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.logDiagnostic('⏹️ Recognition ended');
      this.updateMicButton('normal');
      hideVoiceStatus();
    };
  }

  async start() {
    if (!this.isSupported) {
      this.showError('Voice recognition not available in this browser');
      return;
    }

    this.diagnostics.attempts++;
    this.logDiagnostic('🎙️ Attempt #' + this.diagnostics.attempts + ' to start recognition');

    try {
      this.recognition.start();
      this.diagnostics.lastError = null;
    } catch (error) {
      this.logDiagnostic('🔴 Start failed: ' + error.message);
      
      // Retry with delay
      if (this.diagnostics.attempts < 3) {
        setTimeout(() => this.start(), 1000);
      } else {
        this.showError('Failed to start voice recognition after 3 attempts. Please refresh page and try again.');
        this.diagnostics.attempts = 0; // Reset for next attempt
      }
    }
  }

  stop() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
  }



  handleError(error) {
    let message = '';
    let solution = '';
    
    switch(error) {
      case 'no-speech':
        message = 'No speech detected';
        solution = 'Please speak clearly and try again. Make sure you\'re in a quiet environment.';
        break;
      case 'audio-capture':
        message = 'No microphone found';
        solution = 'Please connect a microphone and refresh the page';
        break;
      case 'not-allowed':
        message = 'Microphone access denied';
        solution = 'Click the lock icon (🔒) in your address bar and allow microphone access';
        break;
      case 'network':
        message = 'Network error occurred';
        solution = 'Check your internet connection and try again';
        break;
      case 'service-not-allowed':
        message = 'Speech recognition service not allowed';
        solution = 'This page must be served over HTTPS. Try accessing via https://';
        break;
      case 'aborted':
        message = 'Recognition was aborted';
        solution = 'Click the microphone button and try speaking again';
        break;
      default:
        message = 'Voice recognition error: ' + error;
        solution = 'Please try typing your question instead';
    }
    
    this.logDiagnostic('🔴 ERROR: ' + message);
    this.showError(message + '. ' + solution);
  }

  logDiagnostic(message) {
    console.log('[Voice Recognition]', message);
  }

  showError(message) {
    addBotMessage('🔴 ' + message, false);
  }

  showWarning(message) {
    addBotMessage('⚠️ ' + message, false);
  }



  updateMicButton(state) {
    const micButton = document.getElementById('micButton');
    if (!micButton) return;
    
    switch(state) {
      case 'listening':
        micButton.classList.add('recording');
        micButton.title = 'Listening... Click to stop';
        break;
      case 'processing':
        micButton.classList.remove('recording');
        micButton.style.backgroundColor = '#f59e0b';
        micButton.title = 'Processing...';
        break;
      case 'normal':
      default:
        micButton.classList.remove('recording');
        micButton.style.backgroundColor = '';
        micButton.title = 'Voice input - Click to speak';
        break;
    }
  }

  handleTranscript(text) {
    const userInput = document.getElementById('userInput');
    if (userInput) {
      userInput.value = text;
      setTimeout(() => sendMessage(), 500);
    }
  }


}

// ===== CHAT APPLICATION STATE =====
let chatHistory = [];
let voiceEnabled = true;
let synthesis = window.speechSynthesis;

// FAQ Knowledge Base - Version 2 with Simple Responses
const faqDatabase = {
  admissions: {
    keywords: ['admission', 'apply', 'eligibility', 'join', 'enroll', 'entrance'],
    response: "RGMCET offers admissions to B.Tech, M.Tech, MBA, MCA, and Ph.D. programs. For B.Tech admissions, candidates should have completed 10+2 with Physics, Chemistry, and Mathematics. Admissions are based on entrance exam scores (EAMCET/JEE). For detailed eligibility and application process, please visit our website www.rgmcet.edu.in or contact the admissions office."
  },
  courses: {
    keywords: ['course', 'program', 'branch', 'btech', 'mtech', 'degree'],
    response: "RGMCET offers various programs: B.Tech in CSE, CSE-DS, ECE, EEE, Mechanical, and Civil Engineering. We also offer M.Tech in multiple specializations, MBA, MCA, and Full-Time Ph.D. programs. Each program is designed with industry-relevant curriculum and hands-on learning opportunities."
  },
  location: {
    keywords: ['location', 'where', 'address', 'campus', 'nandyal'],
    response: "RGMCET is located on NH-40 (old NH-18) in Nandyal, Andhra Pradesh. The college has a sprawling 32.04-acre campus with modern infrastructure. It's easily accessible from Nandyal city and well-connected by road."
  },
  placements: {
    keywords: ['placement', 'job', 'company', 'recruit', 'career'],
    response: "RGMCET has a dedicated Training and Placement Cell that works to provide excellent placement opportunities. Many reputed companies visit our campus for recruitment. Our students have been placed in leading organizations across various sectors. The college also provides pre-placement training to enhance student employability."
  },
  facilities: {
    keywords: ['facility', 'infrastructure', 'library', 'lab', 'hostel', 'sports'],
    response: "RGMCET offers world-class facilities including modern laboratories for each department, a well-stocked library, hostel accommodation for boys and girls, sports facilities through RGM Sports Club, transportation services, computer centers, and seminar halls. We ensure students have access to all resources needed for holistic development."
  },
  fees: {
    keywords: ['fee', 'cost', 'payment', 'scholarship'],
    response: "The fee structure varies by program and category. RGMCET offers various scholarships and financial aid options for eligible students. For detailed fee structure and scholarship information, please contact the admissions office or visit our website www.rgmcet.edu.in."
  },
  contact: {
    keywords: ['contact', 'phone', 'email', 'reach'],
    response: "You can contact RGMCET through: Website: www.rgmcet.edu.in. For specific inquiries, please visit the contact us section on our website or visit the college office during working hours (Monday-Saturday, 9:00 AM - 5:00 PM)."
  },
  about: {
    keywords: ['about', 'history', 'founder', 'chairman'],
    response: "Rajeev Gandhi Memorial College of Engineering and Technology was founded in 1995 by our visionary Chairman 'Vidyarathna' Dr. M. Santhiramudu. The institution was established with the motto 'Education for Peace'. From 1995 to today, RGMCET has achieved significant milestones in providing quality technical education and has become a leading institution in Andhra Pradesh."
  },
  activities: {
    keywords: ['activity', 'nss', 'event', 'cultural', 'sports'],
    response: "RGMCET encourages extensive extracurricular activities including NSS Units (National Service Scheme), RGM Sports Club, Yogandhra yoga programs, technical festivals, guest lectures, workshops, and various cultural events. Recent events include robotics and IoT lectures, Education 4.0 programs, and community service initiatives like e-waste awareness campaigns."
  },
  departments: {
    keywords: ['department', 'faculty', 'cse', 'ece', 'eee'],
    response: "RGMCET has departments for Computer Science and Engineering (including Data Science specialization), Electronics and Communication Engineering, Electrical and Electronics Engineering, Mechanical Engineering, Civil Engineering, and English. Each department has experienced faculty, modern laboratories, and focuses on both theoretical and practical learning."
  }
};

// DOM Elements
const chatMessages = document.getElementById('chatMessages');
const userInput = document.getElementById('userInput');
const sendButton = document.getElementById('sendButton');
const micButton = document.getElementById('micButton');
const voiceToggle = document.getElementById('voiceToggle');
const clearChat = document.getElementById('clearChat');
const voiceStatus = document.getElementById('voiceStatus');
const voiceStatusText = document.getElementById('voiceStatusText');
const quickSuggestions = document.getElementById('quickSuggestions');



// Show voice status indicator
function showVoiceStatus(text) {
  voiceStatusText.textContent = text;
  voiceStatus.style.display = 'flex';
}

// Hide voice status indicator
function hideVoiceStatus() {
  voiceStatus.style.display = 'none';
}

// Add message to chat
function addMessage(text, isUser = false) {
  const message = {
    text: text,
    isUser: isUser,
    timestamp: new Date()
  };
  chatHistory.push(message);
  renderMessage(message);
  scrollToBottom();
}

// Render message in chat
function renderMessage(message) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${message.isUser ? 'user' : 'bot'}`;
  
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = message.isUser ? '👤' : '🤖';
  
  const content = document.createElement('div');
  content.className = 'message-content';
  
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  bubble.textContent = message.text;
  
  const timestamp = document.createElement('div');
  timestamp.className = 'message-timestamp';
  timestamp.textContent = formatTime(message.timestamp);
  
  content.appendChild(bubble);
  content.appendChild(timestamp);
  messageDiv.appendChild(avatar);
  messageDiv.appendChild(content);
  
  chatMessages.appendChild(messageDiv);
}

// Format timestamp
function formatTime(date) {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

// Scroll to bottom of chat
function scrollToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Add user message
function addUserMessage(text) {
  addMessage(text, true);
}

// Add bot message with typing effect
function addBotMessage(text, speak = true) {
  // Show typing indicator
  const typingDiv = document.createElement('div');
  typingDiv.className = 'message bot';
  typingDiv.id = 'typing-indicator';
  
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = '🤖';
  
  const content = document.createElement('div');
  content.className = 'message-content';
  
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  
  const typingIndicator = document.createElement('div');
  typingIndicator.className = 'typing-indicator';
  typingIndicator.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
  
  bubble.appendChild(typingIndicator);
  content.appendChild(bubble);
  typingDiv.appendChild(avatar);
  typingDiv.appendChild(content);
  chatMessages.appendChild(typingDiv);
  scrollToBottom();
  
  // Remove typing indicator and show actual message after delay
  setTimeout(() => {
    const typing = document.getElementById('typing-indicator');
    if (typing) typing.remove();
    addMessage(text, false);
    
    // Speak the response if voice is enabled
    if (speak && voiceEnabled) {
      speakText(text);
    }
  }, 800);
}

// Text-to-speech function
function speakText(text) {
  if (!synthesis) return;
  
  // Cancel any ongoing speech
  synthesis.cancel();
  
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;
  utterance.lang = 'en-US';
  
  utterance.onstart = () => {
    showVoiceStatus('Speaking...');
  };
  
  utterance.onend = () => {
    hideVoiceStatus();
  };
  
  utterance.onerror = (event) => {
    console.error('Speech synthesis error:', event);
    hideVoiceStatus();
  };
  
  synthesis.speak(utterance);
}

// Find best matching FAQ response
function findFAQResponse(query) {
  const lowercaseQuery = query.toLowerCase();
  let bestMatch = null;
  let highestScore = 0;
  
  // Check each FAQ category
  for (const [category, faq] of Object.entries(faqDatabase)) {
    let score = 0;
    
    // Count keyword matches
    for (const keyword of faq.keywords) {
      if (lowercaseQuery.includes(keyword)) {
        score += keyword.length; // Longer keywords get higher weight
      }
    }
    
    if (score > highestScore) {
      highestScore = score;
      bestMatch = faq.response;
    }
  }
  
  // Return best match if score is sufficient, otherwise return default response
  if (highestScore > 0) {
    return bestMatch;
  } else {
    return getDefaultResponse();
  }
}

// Get default response for unmatched queries
function getDefaultResponse() {
  return "I'm not sure I understand that question. I can help you with information about:\n\n" +
    "📚 Courses offered at RGMCET\n" +
    "📝 Admissions process and eligibility\n" +
    "📍 Campus location and facilities\n" +
    "💼 Placement opportunities\n" +
    "💰 Fee structure\n" +
    "📞 Contact information\n" +
    "🎓 About RGMCET\n" +
    "🎉 Student activities and events\n\n" +
    "Please try asking about any of these topics, or click one of the quick suggestion buttons below!";
}

// Send message
function sendMessage() {
  const text = userInput.value.trim();
  
  if (text === '') return;
  
  // Add user message
  addUserMessage(text);
  
  // Clear input
  userInput.value = '';
  
  // Process query and get response
  const response = findFAQResponse(text);
  
  // Add bot response
  addBotMessage(response);
}

// Toggle voice output
function toggleVoice() {
  voiceEnabled = !voiceEnabled;
  
  if (voiceEnabled) {
    voiceToggle.classList.remove('muted');
    voiceToggle.querySelector('.voice-status').textContent = 'Voice On';
    voiceToggle.querySelector('.voice-icon').textContent = '🔊';
  } else {
    voiceToggle.classList.add('muted');
    voiceToggle.querySelector('.voice-status').textContent = 'Voice Off';
    voiceToggle.querySelector('.voice-icon').textContent = '🔇';
    // Stop any ongoing speech
    if (synthesis) synthesis.cancel();
  }
}

// Clear chat history
function clearChatHistory() {
  chatHistory = [];
  chatMessages.innerHTML = '';
  showWelcomeMessage();
}

// Show welcome message
function showWelcomeMessage() {
  const welcomeText = "Hello! I'm the RGMCET AI Assistant. I can help you with information about admissions, courses, placements, campus facilities, and more. You can type your question or click the microphone to speak! How can I assist you today?";
  addBotMessage(welcomeText, false);
}





// Start/stop voice recording
function toggleRecording() {
  if (!voiceManager) {
    addBotMessage('Voice recognition system not initialized. Please refresh the page.', false);
    return;
  }
  
  if (!voiceManager.isSupported) {
    addBotMessage('Voice recognition is not supported in your browser. Please use Chrome, Edge, or Safari.', false);
    return;
  }
  
  if (voiceManager.isListening) {
    voiceManager.stop();
  } else {
    voiceManager.start();
  }
}

// Event Listeners
sendButton.addEventListener('click', sendMessage);

userInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendMessage();
  }
});

micButton.addEventListener('click', toggleRecording);

voiceToggle.addEventListener('click', toggleVoice);

clearChat.addEventListener('click', () => {
  if (confirm('Are you sure you want to clear the chat history?')) {
    clearChatHistory();
  }
});

// Quick suggestion chips
quickSuggestions.addEventListener('click', (e) => {
  if (e.target.classList.contains('chip')) {
    const question = e.target.getAttribute('data-question');
    userInput.value = question;
    sendMessage();
  }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  // Escape to stop voice
  if (e.key === 'Escape') {
    if (isRecording && recognition) {
      recognition.stop();
    }
    if (synthesis) {
      synthesis.cancel();
      hideVoiceStatus();
    }
  }
});

// ===== INITIALIZE APPLICATION =====
let voiceManager;

function init() {
  voiceManager = new VoiceRecognitionManager();
  showWelcomeMessage();
  userInput.focus();
}

// Start the application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}