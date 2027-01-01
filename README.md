<div align="center">
  <h1>OstroJS Framework</h1>
  
</div>
<br />

<div align="center">
  <h3>OstroJS Console</h3>
  <p>Console Module for OstroJS</p>
</div>

<br />

<div align="center">

![][javascript-image] [![license-image]][license-url] [![nodejs-image]][npm-url]

</div>

<div align="center">
  <h3>
    <a href="https://ostrojs.com">
      Website
    </a>
   
  </h3>
</div>

## Creating Custom Commands

Install `@ostro/console` and save this Assistant command as `assistant.cjs`.
Give the command a name with `$signature`, register an instance with `add`,
and pass only the user arguments to `run`.

```js
const { default: Application } = require('@ostro/console');
const { default: Command } = require('@ostro/console/command');

class Greet extends Command {
    get $signature() { return 'greet'; }
    get $description() { return 'Greet someone'; }

    get $arguments() {
        return [
            this.createArgument('name').required(),
            this.createArgument('greeting').default('Hello'),
        ];
    }

    get $options() {
        return [
            this.createOption('-s, --shout'),
            this.createOption('-f, --from <sender>'),
        ];
    }

    handle() {
        const sender = this.option('from');
        const message = this.argument('greeting') + ', ' + this.argument('name');
        const text = sender ? message + ' from ' + sender : message;
        console.log(this.option('shout') ? text.toUpperCase() : text);
    }
}

const app = new Application();
app.add(new Greet());
app.run(process.argv.slice(2));
```

```sh
node assistant.cjs greet Ada
# Hello, Ada
node assistant.cjs greet Ada Hi -f Lin -s
# HI, ADA FROM LIN
```

Arguments are positional, in the order returned by `$arguments`. They are
optional unless marked `.required()`. Here `name` is required, while
`greeting` defaults to `Hello` when omitted.

Options use the long name without dashes in `this.option()`. The boolean
flag `-s` is an alias for `--shout`. The option `-f` (or `--from`) is
optional, but `<sender>` requires a value when the option is present.

[javascript-image]: https://img.shields.io/badge/JS-javascript-green
[javascript-url]:  "javascript"

[nodejs-image]: https://img.shields.io/badge/node-%3E%3D%2012.0.0-green
[npm-url]: https://npmjs.org/package/@ostro/console "npm"

[license-image]: https://img.shields.io/github/license/ostrojs/console
[license-url]: LICENSE.md "license"
