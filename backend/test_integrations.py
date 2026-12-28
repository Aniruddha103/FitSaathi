import base64
import os
import unittest
from types import SimpleNamespace as Item
from unittest.mock import Mock, patch

from fastapi.testclient import TestClient
import main
import voice_session


class Integrations(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.object(main, 'refresh_key'))
        self.enterContext(patch.object(main, 'key', 'test'))
        self.service = self.enterContext(patch.object(main, 'client', Mock()))
        self.enterContext(patch.object(main.studio, 'reserve'))
        self.enterContext(patch.object(main.cowork, 'reserve'))
        self.enterContext(patch.dict(main.studio.jobs, clear=True))
        main.recent.clear()
        self.api = TestClient(main.app, headers={'X-FitSaathi': '1'})

    def test_dub_and_pending_export(self):
        self.service.text_to_speech.convert.return_value.audios = [base64.b64encode(b'RIFFtest')]
        d = self.service.dubbing
        d.create.return_value.data = Item(upload_url='https://signed.example', job_id='internal')
        res = self.api.post('/api/dub', json={'text':'Roll your shoulders.', 'target':'mr-IN'})
        ticket = res.json()
        self.assertEqual(set(ticket), {'ticket'})
        self.assertFalse(d.create.call_args.kwargs['voice_cloning'])
        d.upload.assert_called_once()
        d.start.assert_called_once()
        d.get_live_status.return_value.data = Item(status='completed', progress=100)
        exports = d.get_export_status.return_value.data
        exports.exports = []
        def check():
            return self.api.post('/api/dub-status', json=ticket).json()
        self.assertEqual(check()['status'], 'processing')
        item = Item(export_type='audio', target_language='mr-IN', is_stale=False,
                    status='completed', download_url='https://example.org/test.wav')
        exports.exports = [item]
        self.assertEqual(check()['url'], item.download_url)
        item.is_stale = True
        self.assertNotIn('url', check())
        d.get_live_status.return_value.data.status = 'failed'
        self.assertEqual(check()['status'], 'failed')

    def test_invalid_ticket_and_language(self):
        self.assertEqual(self.api.post('/api/dub-status', json={'ticket':'z'*32}).status_code,404)
        self.assertEqual(self.api.post('/api/dub',json={'text':'test','target':'xx'}).status_code,422)
        self.service.dubbing.get_live_status.assert_not_called()

    def test_cowork(self):
        with patch.dict(os.environ,FITSAATHI_COWORK_AGENT_ID=''):
            self.assertFalse(self.api.get('/api/cowork').json()['available'])
        with patch.dict(os.environ,FITSAATHI_COWORK_AGENT_ID='agent'), patch.object(main.cowork.httpx,'Client') as client:
            api = client.return_value.__enter__.return_value
            api.post.return_value.raise_for_status.return_value.json.return_value = {'id':'session','responseId':'result'}
            def extract(raw):
                api.get.return_value.raise_for_status.return_value.json.side_effect = [
                    {'status':'completed'}, {'output':[{'parts':[{'type':'text','text':raw}]}]}]
                return self.api.post('/api/cowork',json={'text':'one day'})
            self.assertEqual(extract('[["11:00","12:00"],["09:00","10:00"]]').json()['text'], '09:00-10:00\n11:00-12:00')
            self.assertEqual(extract('[["09:00","11:00"],["13:00","12:00"]]').status_code,422)
            self.assertEqual(extract('guess').status_code,422)

    def test_voice(self):
        self.assertTrue(voice_session.review_link('Review #break/desk/8.').endswith('/#break/desk/8'))
        for bad in ('#break/desk/80', '#break/desk/0', '#break/quiet/1/go', 'https://example.org'):
            self.assertIsNone(voice_session.review_link(bad))
