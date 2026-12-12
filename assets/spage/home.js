const speakButton = document.querySelector('[data-speak]');

if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function') {
    speakButton.addEventListener('click', () => {
        const answer = document.querySelector('.demo-answer');
        const speech = new SpeechSynthesisUtterance(answer.textContent);
        speech.lang = 'en-US';
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(speech);
    });
} else {
    speakButton.hidden = true;
}
