const speakButton = document.querySelector('[data-speak]');

if (window.mceSpeech?.supported) {
    speakButton.addEventListener('click', () => {
        window.mceSpeech.speak(document.querySelector('.demo-answer').textContent);
    });
} else {
    speakButton.hidden = true;
}
