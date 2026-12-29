(() => {
  const dialog = document.getElementById('architecture');
  if (!dialog || !dialog.showModal) return;
  // Pinned revisions keep each explanation tied to the code it describes.
  const flows = {
    voiceops: {
      title: 'How Ava books a time',
      source: 'voiceops-ai-receptionist/blob/f17743381fa13c4ce22127952835ea32e56dc6bb/',
      steps: [
        ['Input', 'Start with a message or a call',
          'The browser sends typed messages and a booking draft to /chat. In hands-free mode it records audio and sends PCM samples to /transcribe. Typed messages skip speech recognition.',
          'index.html', 'app.py'],
        ['Speech', 'Turn audio into a message',
          'Vosk handles English when its model is installed. Mixed-language mode uses a local Whisper model. The browser sends the transcript and current draft to /call/turn.',
          'tools/speech.py', 'index.html'],
        ['Draft', 'Find times that fit',
          'The local conversation handler checks the calendar and filters available slots. An optional Qwen model helps interpret scheduling preferences. The browser keeps the updated draft between turns.',
          'tools/conversation.py', 'tools/understanding.py'],
        ['Booking', 'Confirm before saving',
          'Once the name, service, day and time are ready, Ava asks for confirmation. On confirmation the calendar rechecks availability. A SQLite constraint prevents two bookings for the same service, date and time.',
          'tools/conversation.py', 'tools/calendar_tool.py'],
        ['Reply', 'Speak the response',
          'Each turn returns a written reply and a version formatted for speech. In local voice mode, /tts uses Kokoro with the Heart voice to generate WAV audio when the model is available.',
          'app.py', 'tools/heart.py', 'tools/spoken.py']
      ]
    },
    deployment: {
      title: 'From GitHub to S3',
      source: 'Deployment-Service-using-S3/blob/6f6a88d572e2849f868926f21152853337f4c76e/',
      steps: [
        ['Submit', 'Send the repository URL',
          'The React form posts the GitHub URL to /deploy. The upload service generates a deployment ID and clones the repository into a folder named after that ID.',
          'frontend/src/components/landing.tsx', 'CBRDS/src/index.ts'],
        ['Source', 'Store the source files in S3',
          'The upload service walks the checkout and uploads its files under output/<id>/ in S3. The worker can retrieve them later using just the deployment ID.',
          'CBRDS/src/index.ts', 'CBRDS/src/aws.ts'],
        ['Queue', 'Hand the ID to Redis',
          'The upload service pushes the ID onto build-queue and records the uploaded status. A separate worker waits for jobs with BRPOP, then downloads the source from S3.',
          'CBRDS/src/index.ts', 'ds/src/index.ts'],
        ['Build', 'Follow the build',
          'The worker runs npm install and npm run build. It broadcasts output over WebSockets. Separately, the React page polls /status for the deployment state stored in Redis.',
          'ds/src/utils.ts', 'ds/src/index.ts', 'frontend/src/components/landing.tsx'],
        ['Output', 'Serve the built files',
          'The worker starts copying the dist folder to S3. The interface links to dist/<id>/index.html. A separate request handler can also use the first part of a hostname to look up files for that deployment.',
          'ds/src/aws.ts', 'frontend/src/components/landing.tsx', 'rh/src/index.ts']
      ]
    }
  };
  const map = dialog.querySelector('.flow-map');
  const [back, next] = dialog.querySelectorAll('.flow-controls button');
  let current, position;
  function show(index) {
    position = index;
    const [, heading, text, ...files] = current.steps[index];
    Array.from(map.children).forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    dialog.querySelector('h3').textContent = heading;
    dialog.querySelector('p').textContent = text;
    const links = files.map(path => {
      const a = document.createElement('a');
      a.href = 'https://github.com/Adityaada0/' + current.source + path;
      a.textContent = path + ' ↗';
      a.target = '_blank';
      a.rel = 'noopener';
      return a;
    });
    dialog.querySelector('.flow-files').replaceChildren(...links);
    dialog.querySelector('.flow-controls span').textContent = (index + 1) + ' / ' + current.steps.length;
    back.disabled = index === 0;
    next.textContent = index === current.steps.length - 1 ? 'Done ✓' : 'Next →';
  }
  for (const trigger of document.querySelectorAll('[data-flow]')) {
    trigger.hidden = false;
    trigger.onclick = () => {
      current = flows[trigger.dataset.flow];
      dialog.querySelector('h2').textContent = current.title;
      map.replaceChildren(...current.steps.map(([label], i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.onclick = () => show(i);
        return b;
      }));
      show(0);
      dialog.showModal();
      dialog.scrollTop = 0;
    };
  }
  back.onclick = () => show(position - 1);
  next.onclick = () => position + 1 === current.steps.length ? dialog.close() : show(position + 1);
})();
