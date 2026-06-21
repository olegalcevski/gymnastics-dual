<?php
require_once __DIR__ . '/_bootstrap.php';
json_response(['authenticated' => is_authenticated()]);
