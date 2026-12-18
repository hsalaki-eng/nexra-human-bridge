import unittest
from nexra_stratumv2_normalize import normalize

class NormalizeTests(unittest.TestCase):
    def test_device_metadata_is_claim_not_attestation(self):
        r = normalize({"type":"SetupConnection","protocol":"MiningProtocol","vendor":"Bitmain","hardware_version":"Antminer S21","firmware":"example","device_id":"demo-001"})
        self.assertEqual(r["identity_status"], "client_declared_unverified")
        self.assertIsNone(r["physical_location"])
        self.assertIsNone(r["serial_number"])
        self.assertEqual(r["model_family_hint"], "antminer s21")

    def test_empty_device_id_does_not_create_serial(self):
        r = normalize({"type":"SetupConnection","vendor":"Bitmain","hardware_version":"S21","firmware":"x","device_id":""})
        self.assertIsNone(r["serial_number"])
        self.assertIn("device_id_missing_or_empty; do_not_invent_serial", r["warnings"])

    def test_worker_or_ip_cannot_set_location(self):
        r = normalize({"type":"SetupConnection","vendor":"unknown","hardware_version":"unknown","observed_ip":"203.0.113.8","worker":"varamin-01","proxy_or_gateway_present":True})
        self.assertIsNone(r["physical_location"])
        self.assertIsNone(r["observed_peer_location"])
        self.assertIn("observed_ip_is_not_physical_device_location", r["warnings"])
        self.assertIn("peer_may_be_proxy_or_gateway", r["warnings"])

    def test_conflicting_model_claim_is_not_auto_resolved(self):
        r = normalize({"type":"SetupConnection","vendor":"Bitmain","hardware_version":"Avalon 1246","firmware":"x"})
        self.assertIsNone(r["model_family_hint"])

    def test_reject_non_setupconnection(self):
        with self.assertRaises(ValueError):
            normalize({"type":"SubmitShares","vendor":"Bitmain"})

if __name__ == "__main__":
    unittest.main()
