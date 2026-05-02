// app.js - LinguaFlow Translation Tool Logic

// --- Populate Language Dropdowns ---
function populateDropdowns() {
  var srcSelect = document.getElementById('sourceLang');
  var tgtSelect = document.getElementById('targetLang');

  LANGUAGES.forEach(function(lang) {
    var opt1 = new Option(lang.name, lang.code);
    srcSelect.add(opt1);

    if (lang.code !== 'auto') {
      var opt2 = new Option(lang.name, lang.code);
      tgtSelect.add(opt2);
    }
  });

  srcSelect.value = 'auto';
  tgtSelect.value = 'es';
}

// --- Swap Source & Target Languages ---
function swapLanguages() {
  var srcSelect = document.getElementById('sourceLang');
  var tgtSelect = document.getElementById('targetLang');
  var inputText = document.getElementById('inputText');
  var outputEl  = document.getElementById('outputText');

  if (srcSelect.value === 'auto') {
    setStatus('Cannot swap when source is Auto Detect', 'error');
    return;
  }

  var prevSrc = srcSelect.value;
  var prevTgt = tgtSelect.value;
  srcSelect.value = prevTgt;
  tgtSelect.value = prevSrc;

  var translatedText = outputEl.dataset.translatedText || '';
  if (translatedText) {
    inputText.value = translatedText;
    updateCharCount();
    resetOutput();
  }
}

// --- Character Counter ---
function updateCharCount() {
  var len = document.getElementById('inputText').value.length;
  document.getElementById('charCount').textContent = len + ' / 500';
}

// --- Keyboard Shortcut: Ctrl+Enter to Translate ---
function handleKeyDown(event) {
  if (event.ctrlKey && event.key === 'Enter') {
    translateText();
  }
}

// --- Status Bar Helper ---
function setStatus(message, type) {
  if (!type) { type = 'info'; }
  var bar = document.getElementById('statusBar');
  bar.textContent = message;
  bar.className = 'status-bar ' + type;
}

// --- Reset Output Panel ---
function resetOutput() {
  var outputEl = document.getElementById('outputText');
  outputEl.innerHTML = '<span class="output-placeholder">Translation will appear here...</span>';
  outputEl.dataset.translatedText = '';
  document.getElementById('copyBtn').disabled = true;
  document.getElementById('ttsOutputBtn').disabled = true;
  document.getElementById('detectedLang').textContent = '';
}

// --- Main Translation Function ---
async function translateText() {
  var inputText    = document.getElementById('inputText').value.trim();
  var sourceLang   = document.getElementById('sourceLang').value;
  var targetLang   = document.getElementById('targetLang').value;
  var outputEl     = document.getElementById('outputText');
  var translateBtn = document.getElementById('translateBtn');

  if (!inputText) {
    setStatus('Please enter some text to translate.', 'error');
    return;
  }

  // Set loading state
  translateBtn.disabled = true;
  translateBtn.textContent = 'Translating...';
  outputEl.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
  document.getElementById('copyBtn').disabled = true;
  document.getElementById('ttsOutputBtn').disabled = true;
  document.getElementById('detectedLang').textContent = '';
  setStatus('Sending request to translation API...', 'info');

  try {
    var langPair;
    if (sourceLang === 'auto') {
      langPair = 'autodetect|' + targetLang;
    } else {
      langPair = sourceLang + '|' + targetLang;
    }

    var apiUrl = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(inputText) + '&langpair=' + langPair;

    var response = await fetch(apiUrl);

    if (!response.ok) {
      throw new Error('Network error: ' + response.status + ' ' + response.statusText);
    }

    var data = await response.json();

    if (data.responseStatus === 200) {
      var translated = data.responseData.translatedText;

      outputEl.textContent = translated;
      outputEl.dataset.translatedText = translated;

      if (data.responseData.detectedLanguage) {
        document.getElementById('detectedLang').textContent = 'Detected: ' + data.responseData.detectedLanguage;
      }

      document.getElementById('copyBtn').disabled = false;
      document.getElementById('ttsOutputBtn').disabled = false;

      setStatus('Translated successfully - ' + inputText.length + ' characters', 'success');

    } else {
      throw new Error(data.responseDetails || 'Translation failed. Please try again.');
    }

  } catch (error) {
    resetOutput();
    setStatus('Error: ' + error.message, 'error');
    console.error('Translation error:', error);

  } finally {
    translateBtn.disabled = false;
    translateBtn.textContent = 'Translate';
  }
}

// --- Copy Translation to Clipboard ---
async function copyTranslation() {
  var text = document.getElementById('outputText').dataset.translatedText;
  if (!text) { return; }

  try {
    await navigator.clipboard.writeText(text);

    var copyBtn = document.getElementById('copyBtn');
    copyBtn.textContent = 'Copied!';
    copyBtn.classList.add('copied');

    setTimeout(function() {
      copyBtn.textContent = 'Copy';
      copyBtn.classList.remove('copied');
    }, 2000);

  } catch (err) {
    setStatus('Could not copy to clipboard. Try manually.', 'error');
  }
}

// --- Text-to-Speech ---
function speakText(side) {
  var text;
  if (side === 'input') {
    text = document.getElementById('inputText').value.trim();
  } else {
    text = document.getElementById('outputText').dataset.translatedText || '';
  }

  if (!text) {
    setStatus('Nothing to speak.', 'error');
    return;
  }

  if (!('speechSynthesis' in window)) {
    setStatus('Text-to-speech is not supported in this browser.', 'error');
    return;
  }

  window.speechSynthesis.cancel();

  var utterance = new SpeechSynthesisUtterance(text);

  if (side === 'input') {
    var srcCode = document.getElementById('sourceLang').value;
    if (srcCode !== 'auto') { utterance.lang = srcCode; }
  } else {
    utterance.lang = document.getElementById('targetLang').value;
  }

  window.speechSynthesis.speak(utterance);
  setStatus('Speaking...', 'info');

  utterance.onend = function() {
    setStatus('Press Ctrl+Enter to translate quickly', 'info');
  };
}

// --- Clear Functions ---
function clearInput() {
  document.getElementById('inputText').value = '';
  updateCharCount();
}

function clearAll() {
  clearInput();
  resetOutput();
  setStatus('Press Ctrl+Enter to translate quickly', 'info');
}

// --- Initialize on Page Load ---
document.addEventListener('DOMContentLoaded', function() {
  populateDropdowns();
});